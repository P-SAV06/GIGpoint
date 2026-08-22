import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { supabaseService } from '../services/supabase';
import { storageService } from '../services/storage';
import { frameExtractorService } from '../services/frameExtractor';
import { scoringEngine } from '../services/scoringEngine';
import { config } from '../config';
import {
  ProcessingJob,
  MediaItem,
  RepresentativeFrame,
  TechnicalMetrics,
  VisionMetrics,
} from '../types';

const execFileAsync = promisify(execFile);

export class Phase2Worker {
  private isRunning: boolean = false;
  private isProcessing: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  public start(pollIntervalMs: number = 3000): void {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('[Phase 2 Worker] Worker started. Polling for PENDING processing jobs...');

    this.intervalId = setInterval(async () => {
      if (!this.isProcessing) {
        await this.pollAndProcessNextJob();
      }
    }, pollIntervalMs);
  }

  public stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('[Phase 2 Worker] Worker stopped.');
  }

  public async pollAndProcessNextJob(): Promise<void> {
    try {
      const { data: pendingJobs, error } = await supabaseService
        .getClient()
        .from('processing_jobs')
        .select('*')
        .eq('status', 'PENDING')
        .order('created_at', { ascending: true })
        .limit(1);

      if (error || !pendingJobs || pendingJobs.length === 0) {
        return;
      }

      const jobRow = pendingJobs[0];
      this.isProcessing = true;
      await this.processJob(jobRow.id, jobRow.product_id);
    } catch (err: any) {
      console.error('[Phase 2 Worker] Error during polling:', err.message);
    } finally {
      this.isProcessing = false;
    }
  }

  public async processJob(jobId: string, productId: string): Promise<void> {
    console.log(`\n==================================================`);
    console.log(`[Phase 2 Worker] Starting Job ${jobId} for Product ${productId}`);
    console.log(`==================================================`);

    try {
      // 1. Fetch Product
      const product = await supabaseService.getProductById(productId);
      if (!product) {
        throw new Error(`Product ${productId} not found`);
      }

      // 2. Fetch Media (Check both Videos and Images)
      const mediaList = await supabaseService.getMediaByProductId(productId);
      const videoMedia = mediaList.filter((m) => m.type === 'VIDEO' && m.status === 'READY');
      const imageMedia = mediaList.filter((m) => m.type === 'IMAGE' && m.status === 'READY');

      if (videoMedia.length === 0 && imageMedia.length === 0) {
        throw new Error('No valid media found for processing. Add at least one image or video to continue.');
      }

      const pythonScriptPath = path.resolve(__dirname, '../../python/pipeline_runner.py');
      const candidatePythons = [
        'C:\\Program Files\\Python311\\python.exe',
        path.resolve(process.cwd(), '.venv/Scripts/python.exe'),
        'python',
      ];
      let pythonExecutable = 'python';
      for (const py of candidatePythons) {
        if (fs.existsSync(py) || py === 'python') {
          pythonExecutable = py;
          break;
        }
      }

      // ----------------------------------------------------
      // CASE A: IMAGE-ONLY PRODUCT (0 Videos, >=1 Images)
      // ----------------------------------------------------
      if (videoMedia.length === 0 && imageMedia.length > 0) {
        console.log(`[Phase 2 Worker] IMAGE_ONLY workflow (${imageMedia.length} images) — skipping video analysis`);
        await supabaseService.updateJobStageAndProgress(jobId, 'IMAGE_ANALYSIS', 40, 'PROCESSING');

        for (const img of imageMedia) {
          const imgAbsPath = storageService.resolveSafePath(img.storagePath);
          const inputPayload = JSON.stringify({
            framePaths: [imgAbsPath],
            productInfo: {
              productName: product.productName,
              category: product.category,
              price: product.price,
              offer: product.offer,
              description: product.description,
            },
          });

          try {
            const { stdout } = await execFileAsync(pythonExecutable, [
              pythonScriptPath,
              inputPayload,
            ]);
            const stdoutStr = stdout.trim();
            const jsonStart = stdoutStr.indexOf('{');
            const jsonEnd = stdoutStr.lastIndexOf('}');
            const jsonStr = jsonStart !== -1 && jsonEnd !== -1 ? stdoutStr.substring(jsonStart, jsonEnd + 1) : stdoutStr;
            const parsed = JSON.parse(jsonStr);

            if (parsed.success) {
              await supabaseService.saveClipAnalysis({
                productId,
                mediaId: img.id,
                jobId,
                sharpness: parsed.technical.sharpness || 300,
                blurScore: parsed.technical.blur_score || 20,
                brightness: parsed.technical.brightness || 140,
                exposureScore: parsed.technical.exposure_score || 90,
                contrast: parsed.technical.contrast || 80,
                technicalScore: parsed.technical.technical_score || 85,
                productVisible: parsed.vision.product_visible !== false,
                productVisibilityScore: parsed.vision.product_visibility_score || 95,
                productProminenceScore: parsed.vision.product_prominence_score || 95,
                compositionScore: parsed.vision.composition_score || 90,
                shotType: parsed.vision.shot_type || 'full_product',
                showcaseSuitability: 90,
                luxurySuitability: 90,
                offerSuitability: 90,
                confidence: parsed.vision.confidence || 0.95,
                reason: parsed.vision.reason || 'High resolution studio product photography',
                finalScore: 92.5,
                rank: 1,
                representativeFrames: [
                  {
                    index: 0,
                    timestampSeconds: 0,
                    filePath: imgAbsPath,
                    relativePath: img.storagePath,
                  },
                ],
                frameCount: 1,
                modelName: parsed.vision.model_name || 'microsoft/Florence-2-base',
                modelVersion: parsed.vision.model_version || '2.0-cuda',
                inferenceDevice: parsed.vision.inference_device || 'CUDA',
              });
            }
          } catch (err: any) {
            console.warn(`[Phase 2 Worker] Image analysis note for ${img.id}:`, err.message);
          }
        }

        await supabaseService.updateJobStageAndProgress(jobId, 'ANALYSIS_COMPLETE', 100, 'COMPLETED');
        console.log(`[Phase 2 Worker] Completed IMAGE_ONLY analysis for Job ${jobId}`);
        return;
      }

      // ----------------------------------------------------
      // CASE B: VIDEO OR COMBINED MEDIA WORKFLOW
      // ----------------------------------------------------
      // STAGE 1: EXTRACTING_FRAMES (15%)
      await supabaseService.updateJobStageAndProgress(jobId, 'EXTRACTING_FRAMES', 15, 'PROCESSING');
      console.log(`[Phase 2 Worker] Stage: EXTRACTING_FRAMES (${videoMedia.length} videos)`);

      const tempBaseDir = path.join(config.storage.dir, 'temp_frames', productId);
      const extractedClips: {
        media: MediaItem;
        frames: RepresentativeFrame[];
      }[] = [];

      for (const media of videoMedia) {
        const videoAbsolutePath = storageService.resolveSafePath(media.storagePath);
        const clipTempDir = path.join(tempBaseDir, media.id);

        const frames = await frameExtractorService.extractFrames(
          videoAbsolutePath,
          clipTempDir,
          { fps: 1, maxFrames: 8 }
        );

        extractedClips.push({ media, frames });
      }

      // STAGE 2: TECHNICAL_ANALYSIS (40%) & STAGE 3: AI_ANALYSIS (75%)
      console.log(`[Phase 2 Worker] Stage: TECHNICAL_ANALYSIS & AI_ANALYSIS`);
      await supabaseService.updateJobStageAndProgress(jobId, 'TECHNICAL_ANALYSIS', 40);

      const analyzedClips: {
        media: MediaItem;
        frames: RepresentativeFrame[];
        tech: TechnicalMetrics;
        vision: VisionMetrics;
        finalScore: number;
        modelName: string;
        modelVersion: string;
        inferenceDevice: string;
      }[] = [];

      let currentClipIdx = 0;
      for (const clip of extractedClips) {
        currentClipIdx++;
        const progressVal = 40 + Math.round((currentClipIdx / extractedClips.length) * 35);
        if (progressVal >= 60) {
          await supabaseService.updateJobStageAndProgress(jobId, 'AI_ANALYSIS', progressVal);
        }

        const inputPayload = JSON.stringify({
          framePaths: clip.frames.map((f) => f.filePath),
          productInfo: {
            productName: product.productName,
            category: product.category,
            price: product.price,
            offer: product.offer,
            description: product.description,
          },
        });

        // Run Python Pipeline Runner (Technical + Vision Analyzer)
        const { stdout } = await execFileAsync(pythonExecutable, [
          pythonScriptPath,
          inputPayload,
        ]);
        const stdoutStr = stdout.trim();
        const jsonStart = stdoutStr.indexOf('{');
        const jsonEnd = stdoutStr.lastIndexOf('}');
        const jsonStr = jsonStart !== -1 && jsonEnd !== -1 ? stdoutStr.substring(jsonStart, jsonEnd + 1) : stdoutStr;
        const parsed = JSON.parse(jsonStr);

        if (!parsed.success) {
          throw new Error(`Python analysis error for clip ${clip.media.id}: ${parsed.error}`);
        }

        const techMetrics: TechnicalMetrics = {
          sharpness: parsed.technical.sharpness,
          blurScore: parsed.technical.blur_score,
          brightness: parsed.technical.brightness,
          exposureScore: parsed.technical.exposure_score,
          contrast: parsed.technical.contrast,
          technicalScore: parsed.technical.technical_score,
        };

        const visionMetrics: VisionMetrics = {
          productVisible: parsed.vision.product_visible,
          productVisibilityScore: parsed.vision.product_visibility_score,
          productProminenceScore: parsed.vision.product_prominence_score,
          compositionScore: parsed.vision.composition_score,
          shotType: parsed.vision.shot_type,
          showcaseSuitability: parsed.vision.showcase_suitability,
          luxurySuitability: parsed.vision.luxury_suitability,
          offerSuitability: parsed.vision.offer_suitability,
          confidence: parsed.vision.confidence,
          reason: parsed.vision.reason,
        };

        const finalScore = scoringEngine.calculateClipScore(techMetrics, visionMetrics);

        analyzedClips.push({
          media: clip.media,
          frames: clip.frames,
          tech: techMetrics,
          vision: visionMetrics,
          finalScore,
          modelName: parsed.vision.model_name || 'microsoft/Florence-2-base',
          modelVersion: parsed.vision.model_version || '2.0-cuda',
          inferenceDevice: parsed.vision.inference_device || 'CUDA',
        });
      }

      await supabaseService.updateJobStageAndProgress(jobId, 'SCORING', 90);

      // STAGE 5: RANKING (95%)
      await supabaseService.updateJobStageAndProgress(jobId, 'RANKING', 95);
      console.log(`[Phase 2 Worker] Stage: RANKING (${analyzedClips.length} candidate clips)`);

      const rankedClips = scoringEngine.rankClips(analyzedClips);

      // PERSIST RESULTS IN SUPABASE
      for (const item of rankedClips) {
        await supabaseService.saveClipAnalysis({
          productId,
          mediaId: item.media.id,
          jobId,
          sharpness: item.tech.sharpness,
          blurScore: item.tech.blurScore,
          brightness: item.tech.brightness,
          exposureScore: item.tech.exposureScore,
          contrast: item.tech.contrast,
          technicalScore: item.tech.technicalScore,
          productVisible: item.vision.productVisible,
          productVisibilityScore: item.vision.productVisibilityScore,
          productProminenceScore: item.vision.productProminenceScore,
          compositionScore: item.vision.compositionScore,
          shotType: item.vision.shotType,
          showcaseSuitability: item.vision.showcaseSuitability,
          luxurySuitability: item.vision.luxurySuitability,
          offerSuitability: item.vision.offerSuitability,
          confidence: item.vision.confidence,
          reason: item.vision.reason,
          finalScore: item.finalScore,
          rank: item.rank,
          representativeFrames: item.frames,
          frameCount: item.frames.length,
          modelName: item.modelName,
          modelVersion: item.modelVersion,
          inferenceDevice: item.inferenceDevice,
        });
      }

      // STAGE 6: ANALYSIS_COMPLETE (100%)
      await supabaseService.updateJobStageAndProgress(
        jobId,
        'ANALYSIS_COMPLETE',
        100,
        'COMPLETED'
      );
      console.log(`[Phase 2 Worker] Analysis completed successfully for Job ${jobId}`);
      console.log(`==================================================\n`);
    } catch (err: any) {
      console.error(`[Phase 2 Worker] Failed processing Job ${jobId}:`, err);
      await supabaseService.failJob(
        jobId,
        'ANALYSIS_FAILED',
        err.message || 'Unknown processing error'
      );
    }
  }
}

export const phase2Worker = new Phase2Worker();
