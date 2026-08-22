import { supabaseService } from '../services/supabase';
import { creativeStrategyService } from '../services/creativeStrategyService';
import { videoRendererService } from '../services/videoRenderer';
import {
  StrategyType,
  VideoGeneration,
  MediaItem,
} from '../types';

export class VideoGenerationWorker {
  private isProcessingMap: Map<string, boolean> = new Map();

  /**
   * Generates all 3 final marketing videos (SHOWCASE, LUXURY, OFFER) for a product.
   */
  public async generateAllVideosForProduct(productId: string): Promise<VideoGeneration[]> {
    console.log(`\n==================================================`);
    console.log(`[VideoGenerationWorker] Starting 3-Video Generation for Product ${productId}`);
    console.log(`==================================================`);

    // 1. Fetch Product
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`Product ${productId} not found`);

    // 2. Fetch Media Map
    const mediaList = await supabaseService.getMediaByProductId(productId);
    const videoMedia = mediaList.filter((m) => m.type === 'VIDEO' && m.status === 'READY');
    
    if (videoMedia.length === 0) {
      throw new Error(`VIDEO_GENERATION_UNAVAILABLE: Video generation is unavailable because no video media was provided for product ${productId}.`);
    }

    // 3. Fetch Phase 2 Clip Analyses
    const analyses = await supabaseService.getClipAnalysesByProductId(productId);
    if (!analyses || analyses.length === 0) {
      throw new Error(`Cannot generate videos: Product ${productId} has no Phase 2 clip analyses. Run AI Media Analysis first.`);
    }

    const mediaMap = new Map<string, MediaItem>();
    mediaList.forEach((m) => mediaMap.set(m.id, m));

    // 4. Generate all 3 Strategies
    const strategies = creativeStrategyService.generateAllStrategies(product, analyses);

    const results: VideoGeneration[] = [];

    for (const strat of strategies) {
      // Save strategy in Supabase
      const savedStrategy = await supabaseService.saveCreativeStrategy(strat);

      // Create Video Generation Job Record
      const nextVersion = await supabaseService.getNextVideoGenerationVersion(
        productId,
        strat.strategyType
      );
      const jobRecord = await supabaseService.createVideoGeneration({
        productId,
        strategyId: savedStrategy.id,
        strategyType: strat.strategyType,
        version: nextVersion,
      });

      try {
        console.log(`[VideoGenerationWorker] Rendering ${strat.strategyType} Video (v${nextVersion})...`);

        const renderRes = await videoRendererService.renderVideo(
          product,
          savedStrategy,
          mediaMap,
          nextVersion,
          async (percent, stage) => {
            await supabaseService.updateVideoGenerationStageAndProgress(
              jobRecord.id,
              stage,
              percent,
              'PROCESSING'
            );
          }
        );

        const completedJob = await supabaseService.completeVideoGeneration(jobRecord.id, {
          outputStoragePath: renderRes.outputStoragePath,
          thumbnailStoragePath: renderRes.thumbnailStoragePath,
          durationSeconds: renderRes.durationSeconds,
          width: renderRes.width,
          height: renderRes.height,
          renderMetadata: renderRes.renderMetadata,
        });

        console.log(`[VideoGenerationWorker] [OK] Completed ${strat.strategyType} Video: ${renderRes.outputStoragePath}`);
        results.push(completedJob);
      } catch (err: any) {
        console.error(`[VideoGenerationWorker] [FAIL] Failed ${strat.strategyType} Video:`, err.message);
        await supabaseService.failVideoGeneration(
          jobRecord.id,
          'RENDER_ERROR',
          err.message || 'Video rendering failed'
        );
        throw err;
      }
    }

    console.log(`[VideoGenerationWorker] All 3 videos generated successfully for Product ${productId}`);
    console.log(`==================================================\n`);

    return results;
  }

  /**
   * Generates or regenerates an individual strategy (e.g. LUXURY v2) independently.
   */
  public async generateSingleStrategy(
    productId: string,
    strategyType: StrategyType
  ): Promise<VideoGeneration> {
    console.log(`\n==================================================`);
    console.log(`[VideoGenerationWorker] Regenerating ${strategyType} Video for Product ${productId}`);
    console.log(`==================================================`);

    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`Product ${productId} not found`);

    const mediaList = await supabaseService.getMediaByProductId(productId);
    const videoMedia = mediaList.filter((m) => m.type === 'VIDEO' && m.status === 'READY');
    if (videoMedia.length === 0) {
      throw new Error(`VIDEO_GENERATION_UNAVAILABLE: Video generation is unavailable because no video media was provided for product ${productId}.`);
    }

    const analyses = await supabaseService.getClipAnalysesByProductId(productId);
    if (!analyses || analyses.length === 0) {
      throw new Error(`Product ${productId} has no Phase 2 clip analyses`);
    }

    const mediaMap = new Map<string, MediaItem>();
    mediaList.forEach((m) => mediaMap.set(m.id, m));

    const strategy = creativeStrategyService.generateStrategy(product, strategyType, analyses);
    const savedStrategy = await supabaseService.saveCreativeStrategy(strategy);

    const nextVersion = await supabaseService.getNextVideoGenerationVersion(productId, strategyType);
    const jobRecord = await supabaseService.createVideoGeneration({
      productId,
      strategyId: savedStrategy.id,
      strategyType,
      version: nextVersion,
    });

    try {
      const renderRes = await videoRendererService.renderVideo(
        product,
        savedStrategy,
        mediaMap,
        nextVersion,
        async (percent, stage) => {
          await supabaseService.updateVideoGenerationStageAndProgress(
            jobRecord.id,
            stage,
            percent,
            'PROCESSING'
          );
        }
      );

      const completedJob = await supabaseService.completeVideoGeneration(jobRecord.id, {
        outputStoragePath: renderRes.outputStoragePath,
        thumbnailStoragePath: renderRes.thumbnailStoragePath,
        durationSeconds: renderRes.durationSeconds,
        width: renderRes.width,
        height: renderRes.height,
        renderMetadata: renderRes.renderMetadata,
      });

      console.log(`[VideoGenerationWorker] [OK] Regenerated ${strategyType} Video v${nextVersion}`);
      return completedJob;
    } catch (err: any) {
      console.error(`[VideoGenerationWorker] [FAIL] Failed regenerating ${strategyType} Video:`, err.message);
      await supabaseService.failVideoGeneration(
        jobRecord.id,
        'RENDER_ERROR',
        err.message || 'Video rendering failed'
      );
      throw err;
    }
  }
}

export const videoGenerationWorker = new VideoGenerationWorker();
