import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import ffmpeg from 'fluent-ffmpeg';
import { config } from '../config';
import { storageService } from './storage';
import {
  Product,
  CreativeStrategy,
  RenderMetadata,
  MediaItem,
} from '../types';

const execFileAsync = promisify(execFile);

export interface RenderResult {
  outputStoragePath: string;
  thumbnailStoragePath: string;
  durationSeconds: number;
  width: number;
  height: number;
  renderMetadata: RenderMetadata;
}

export class VideoRendererService {
  private getFfmpegPath(): string {
    const possibleFfmpeg = [
      'C:\\Users\\varma\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0-full_build\\bin\\ffmpeg.exe',
      'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
      'ffmpeg',
    ];
    for (const p of possibleFfmpeg) {
      if (fs.existsSync(p) || p === 'ffmpeg') return p;
    }
    return 'ffmpeg';
  }

  private getPythonPath(): string {
    const candidatePythons = [
      'C:\\Program Files\\Python311\\python.exe',
      path.resolve(process.cwd(), '.venv/Scripts/python.exe'),
      'python',
    ];
    for (const py of candidatePythons) {
      if (fs.existsSync(py) || py === 'python') return py;
    }
    return 'python';
  }

  /**
   * Renders a 9:16 vertical marketing video for a given creative strategy.
   */
  public async renderVideo(
    product: Product,
    strategy: CreativeStrategy,
    mediaMap: Map<string, MediaItem>,
    version: number = 1,
    onProgress?: (percent: number, stageName: string) => Promise<void>
  ): Promise<RenderResult> {
    const startTime = Date.now();
    const tempDir = path.join(
      config.storage.dir,
      'temp_render',
      product.id,
      `${strategy.strategyType.toLowerCase()}_v${version}_${Date.now()}`
    );
    fs.mkdirSync(tempDir, { recursive: true });

    const ffmpegBin = this.getFfmpegPath();
    const pythonBin = this.getPythonPath();

    try {
      if (onProgress) await onProgress(10, 'CLIP_SELECTION');

      // 1. Generate Transparent Overlay PNG
      const overlayScript = path.resolve(__dirname, '../../python/overlay_generator.py');
      const overlayPngPath = path.join(tempDir, 'overlay.png');
      const overlayPayload = JSON.stringify({
        strategyType: strategy.strategyType,
        productName: product.productName,
        category: product.category,
        price: product.price,
        offer: product.offer,
      });

      await execFileAsync(pythonBin, [overlayScript, overlayPayload, overlayPngPath]);

      if (onProgress) await onProgress(30, 'COMPOSITION');

      // 2. Prepare & Normalize Each Clip to 1080x1920 9:16 30fps
      const normalizedClipPaths: string[] = [];
      const clipSelections = strategy.clipSelections;

      for (let i = 0; i < clipSelections.length; i++) {
        const sel = clipSelections[i];
        const media = mediaMap.get(sel.mediaId);
        if (!media) {
          throw new Error(`Source media not found for clip selection: ${sel.mediaId}`);
        }

        const sourceVideoPath = storageService.resolveSafePath(media.storagePath);
        if (!fs.existsSync(sourceVideoPath)) {
          throw new Error(`Video file missing on disk: ${sourceVideoPath}`);
        }

        const normClipPath = path.join(tempDir, `norm_clip_${i + 1}.mp4`);
        const duration = sel.duration || 4.0;

        // Intelligent 9:16 product-aware crop & scale filter
        // If landscape (e.g. 1920x1080), crops center 9:16 window and scales to 1080x1920
        const vfFilter = `crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=1080:1920:flags=lanczos,setsar=1,fps=30`;

        // Normalize clip with video and silent audio if missing
        await execFileAsync(ffmpegBin, [
          '-y',
          '-ss', '0',
          '-t', duration.toString(),
          '-i', sourceVideoPath,
          '-vf', vfFilter,
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '20',
          '-pix_fmt', 'yuv420p',
          '-an', // Normalize without audio conflicts first
          normClipPath,
        ]);

        normalizedClipPaths.push(normClipPath);
      }

      if (onProgress) await onProgress(60, 'RENDERING');

      // 3. Concatenate Clips via FFmpeg concat demuxer
      const concatListFile = path.join(tempDir, 'concat_list.txt');
      const concatContent = normalizedClipPaths
        .map((p) => `file '${p.replace(/\\/g, '/')}'`)
        .join('\n');
      fs.writeFileSync(concatListFile, concatContent, 'utf-8');

      const rawConcatVideoPath = path.join(tempDir, 'concatenated_raw.mp4');
      await execFileAsync(ffmpegBin, [
        '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', concatListFile,
        '-c', 'copy',
        rawConcatVideoPath,
      ]);

      if (onProgress) await onProgress(80, 'RENDERING');

      // 4. Composite Overlay & Add Audio
      const renderedFinalPath = path.join(tempDir, 'final_rendered.mp4');
      
      // Filtergraph: overlay transparent graphics over video stream
      const filterGraph = `[0:v][1:v]overlay=0:0:format=auto[outv]`;

      // Render with silent audio generator for universal compatibility
      await execFileAsync(ffmpegBin, [
        '-y',
        '-i', rawConcatVideoPath,
        '-i', overlayPngPath,
        '-f', 'lavfi',
        '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
        '-filter_complex', filterGraph,
        '-map', '[outv]',
        '-map', '2:a',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-b:v', '4500k',
        '-maxrate', '5500k',
        '-bufsize', '8000k',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-shortest',
        renderedFinalPath,
      ]);

      // 5. Generate 9:16 High-Res Thumbnail (at 1.0s)
      const thumbnailTempPath = path.join(tempDir, 'thumbnail.jpg');
      await execFileAsync(ffmpegBin, [
        '-y',
        '-ss', '00:00:01.000',
        '-i', renderedFinalPath,
        '-vframes', '1',
        '-q:v', '2',
        thumbnailTempPath,
      ]);

      // 6. Move final outputs to persistent storage
      const relativeVideoDir = `products/${product.id}/generated/videos`;
      const relativeThumbDir = `products/${product.id}/generated/thumbnails`;
      const videoFilename = `${strategy.strategyType.toLowerCase()}_v${version}.mp4`;
      const thumbFilename = `${strategy.strategyType.toLowerCase()}_v${version}.jpg`;

      const persistentVideoPath = storageService.resolveSafePath(
        path.join(relativeVideoDir, videoFilename)
      );
      const persistentThumbPath = storageService.resolveSafePath(
        path.join(relativeThumbDir, thumbFilename)
      );

      fs.mkdirSync(path.dirname(persistentVideoPath), { recursive: true });
      fs.mkdirSync(path.dirname(persistentThumbPath), { recursive: true });

      fs.copyFileSync(renderedFinalPath, persistentVideoPath);
      fs.copyFileSync(thumbnailTempPath, persistentThumbPath);

      const renderDurationMs = Date.now() - startTime;

      const renderMetadata: RenderMetadata = {
        fps: 30,
        bitrateKbps: 4500,
        videoCodec: 'H.264 (libx264)',
        audioCodec: 'AAC',
        renderDurationMs,
        width: 1080,
        height: 1920,
        aspectRatio: '9:16',
        intermediateClipCount: normalizedClipPaths.length,
      };

      if (onProgress) await onProgress(100, 'COMPLETED');

      return {
        outputStoragePath: path.join(relativeVideoDir, videoFilename).replace(/\\/g, '/'),
        thumbnailStoragePath: path.join(relativeThumbDir, thumbFilename).replace(/\\/g, '/'),
        durationSeconds: strategy.targetDurationSeconds,
        width: 1080,
        height: 1920,
        renderMetadata,
      };
    } finally {
      // 7. Cleanup temporary workspace
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (err) {
        // Ignored
      }
    }
  }
}

export const videoRendererService = new VideoRendererService();
