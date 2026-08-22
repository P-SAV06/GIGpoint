import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { RepresentativeFrame } from '../types';

const execFileAsync = promisify(execFile);

export interface FrameExtractionOptions {
  fps?: number;
  maxFrames?: number;
  quality?: number;
}

export class FrameExtractorService {
  /**
   * Extracts representative frames from a video file using FFmpeg.
   */
  public async extractFrames(
    videoPath: string,
    outputDir: string,
    options: FrameExtractionOptions = {}
  ): Promise<RepresentativeFrame[]> {
    if (!fs.existsSync(videoPath)) {
      throw new Error(`Source video not found: ${videoPath}`);
    }

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Probe video duration
    const probeDuration = await this.getVideoDuration(videoPath);
    const duration = probeDuration || 1;
    const targetFps = options.fps || 1; // 1 frame per second
    const maxFrames = options.maxFrames || 12;

    const framePattern = path.join(outputDir, 'frame_%03d.jpg');

    // Run FFmpeg to extract frames evenly
    // select='not(mod(n\,round(r/fps)))' or fps filter
    await execFileAsync('ffmpeg', [
      '-y',
      '-i', videoPath,
      '-vf', `fps=${targetFps}`,
      '-q:v', String(options.quality || 2),
      framePattern,
    ]);

    // Read generated frames from outputDir
    const files = fs
      .readdirSync(outputDir)
      .filter((f) => f.startsWith('frame_') && f.endsWith('.jpg'))
      .sort();

    const frames: RepresentativeFrame[] = [];
    const intervalSeconds = 1 / targetFps;

    files.forEach((filename, idx) => {
      if (idx >= maxFrames) return;
      const fullPath = path.join(outputDir, filename);
      const timestamp = Math.min(idx * intervalSeconds, duration);

      frames.push({
        index: idx,
        timestampSeconds: Math.round(timestamp * 100) / 100,
        filePath: fullPath,
        relativePath: filename,
      });
    });

    if (frames.length === 0) {
      throw new Error(`No frames could be extracted from video ${videoPath}`);
    }

    return frames;
  }

  private async getVideoDuration(videoPath: string): Promise<number | null> {
    try {
      const { stdout } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'json',
        videoPath,
      ]);
      const data = JSON.parse(stdout);
      return data.format?.duration ? parseFloat(data.format.duration) : null;
    } catch {
      return null;
    }
  }
}

export const frameExtractorService = new FrameExtractorService();
