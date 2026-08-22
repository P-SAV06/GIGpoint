import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { MediaType } from '../types';

const execFileAsync = promisify(execFile);

export interface MediaValidationResult {
  valid: boolean;
  type: MediaType;
  mimeType: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  error?: string;
}

export class MediaValidator {
  /**
   * Validates file headers to determine true file type and detect extension spoofing.
   */
  public async validateFileContent(
    filePath: string,
    originalFilename: string
  ): Promise<MediaValidationResult> {
    const ext = originalFilename.split('.').pop()?.toLowerCase() || '';

    // Read first 64 bytes for magic number header checking
    const fd = await fs.promises.open(filePath, 'r');
    const headerBuffer = Buffer.alloc(64);
    await fd.read(headerBuffer, 0, 64, 0);
    await fd.close();

    // Check Image Signatures
    if (this.isJpeg(headerBuffer)) {
      if (!['jpg', 'jpeg'].includes(ext)) {
        return { valid: false, type: 'IMAGE', mimeType: 'image/jpeg', width: null, height: null, durationSeconds: null, error: `Content is JPEG but extension is .${ext}` };
      }
      const dims = await this.probeMedia(filePath);
      return { valid: true, type: 'IMAGE', mimeType: 'image/jpeg', width: dims.width, height: dims.height, durationSeconds: null };
    }

    if (this.isPng(headerBuffer)) {
      if (ext !== 'png') {
        return { valid: false, type: 'IMAGE', mimeType: 'image/png', width: null, height: null, durationSeconds: null, error: `Content is PNG but extension is .${ext}` };
      }
      const dims = await this.probeMedia(filePath);
      return { valid: true, type: 'IMAGE', mimeType: 'image/png', width: dims.width, height: dims.height, durationSeconds: null };
    }

    if (this.isWebp(headerBuffer)) {
      if (ext !== 'webp') {
        return { valid: false, type: 'IMAGE', mimeType: 'image/webp', width: null, height: null, durationSeconds: null, error: `Content is WEBP but extension is .${ext}` };
      }
      const dims = await this.probeMedia(filePath);
      return { valid: true, type: 'IMAGE', mimeType: 'image/webp', width: dims.width, height: dims.height, durationSeconds: null };
    }

    // Check Video Formats (MP4, MOV, WEBM)
    if (['mp4', 'mov', 'webm'].includes(ext)) {
      try {
        const probe = await this.probeMedia(filePath);
        if (!probe.hasVideo) {
          return {
            valid: false,
            type: 'VIDEO',
            mimeType: `video/${ext}`,
            width: null,
            height: null,
            durationSeconds: null,
            error: 'File does not contain a valid video stream or is corrupt',
          };
        }

        let mimeType = 'video/mp4';
        if (ext === 'mov') mimeType = 'video/quicktime';
        if (ext === 'webm') mimeType = 'video/webm';

        return {
          valid: true,
          type: 'VIDEO',
          mimeType,
          width: probe.width,
          height: probe.height,
          durationSeconds: probe.durationSeconds,
        };
      } catch (err: any) {
        return {
          valid: false,
          type: 'VIDEO',
          mimeType: `video/${ext}`,
          width: null,
          height: null,
          durationSeconds: null,
          error: `Corrupt or unreadable video file: ${err.message}`,
        };
      }
    }

    return {
      valid: false,
      type: 'IMAGE',
      mimeType: 'application/octet-stream',
      width: null,
      height: null,
      durationSeconds: null,
      error: `Unsupported or invalid media format: .${ext}`,
    };
  }

  private isJpeg(buf: Buffer): boolean {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }

  private isPng(buf: Buffer): boolean {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }

  private isWebp(buf: Buffer): boolean {
    if (buf.length < 12) return false;
    const riff = buf.toString('ascii', 0, 4);
    const webp = buf.toString('ascii', 8, 12);
    return riff === 'RIFF' && webp === 'WEBP';
  }

  /**
   * Uses ffprobe to extract dimensions, duration, and stream information.
   */
  public async probeMedia(filePath: string): Promise<{
    width: number | null;
    height: number | null;
    durationSeconds: number | null;
    hasVideo: boolean;
  }> {
    try {
      const { stdout } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'stream=width,height,codec_type,duration:format=duration',
        '-of', 'json',
        filePath,
      ]);

      const data = JSON.parse(stdout);
      let width: number | null = null;
      let height: number | null = null;
      let durationSeconds: number | null = null;
      let hasVideo = false;

      if (data.streams && Array.isArray(data.streams)) {
        const videoStream = data.streams.find((s: any) => s.codec_type === 'video');
        if (videoStream) {
          hasVideo = true;
          width = videoStream.width || null;
          height = videoStream.height || null;
          if (videoStream.duration) {
            durationSeconds = parseFloat(videoStream.duration);
          }
        }
      }

      if (!durationSeconds && data.format && data.format.duration) {
        durationSeconds = parseFloat(data.format.duration);
      }

      return {
        width,
        height,
        durationSeconds: durationSeconds ? Math.round(durationSeconds * 1000) / 1000 : null,
        hasVideo,
      };
    } catch (err: any) {
      throw new Error(`FFprobe inspection failed: ${err.message}`);
    }
  }
}

export const mediaValidator = new MediaValidator();
