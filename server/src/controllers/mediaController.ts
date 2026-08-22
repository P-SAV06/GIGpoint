import { Request, Response } from 'express';
import Busboy from 'busboy';
import path from 'path';
import fs from 'fs';
import { supabaseService } from '../services/supabase';
import { storageService } from '../services/storage';
import { mediaValidator } from '../services/mediaValidator';
import { config } from '../config';
import { MediaUploadResult } from '../types';

export class MediaController {
  /**
   * Handles multi-file streaming uploads directly to storage, validates content,
   * extracts metadata, and records media items in Supabase.
   */
  public static async uploadMedia(req: Request, res: Response): Promise<void> {
    const { id: productId } = req.params;

    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    try {
      // Verify product exists in Supabase
      const product = await supabaseService.getProductById(productId);
      if (!product) {
        res.status(404).json({ error: `Product with ID ${productId} not found` });
        return;
      }

      const busboy = Busboy({
        headers: req.headers,
        limits: {
          fileSize: config.storage.maxFileSizeBytes,
        },
      });

      const uploadPromises: Promise<MediaUploadResult>[] = [];

      busboy.on('file', (fieldname, fileStream, info) => {
        const { filename, mimeType } = info;
        const sanitizedFilename = path.basename(filename);

        const uploadTask = (async (): Promise<MediaUploadResult> => {
          let savedFile: { storagePath: string; absolutePath: string; sizeBytes: number } | null = null;
          try {
            // Stream directly to secure storage directory
            savedFile = await storageService.saveStream(
              fileStream,
              `product_${productId}`,
              sanitizedFilename,
              config.storage.maxFileSizeBytes
            );

            // Validate actual file content (magic numbers + ffprobe)
            const validation = await mediaValidator.validateFileContent(
              savedFile.absolutePath,
              sanitizedFilename
            );

            if (!validation.valid) {
              // Delete invalid file from storage
              await storageService.delete(savedFile.storagePath);
              return {
                success: false,
                filename: sanitizedFilename,
                error: validation.error || 'Media validation failed',
              };
            }

            // Persist media record in Supabase database
            const mediaItem = await supabaseService.createMedia({
              productId,
              type: validation.type,
              storagePath: savedFile.storagePath,
              filename: sanitizedFilename,
              mimeType: validation.mimeType,
              durationSeconds: validation.durationSeconds,
              width: validation.width,
              height: validation.height,
              fileSizeBytes: savedFile.sizeBytes,
              status: 'READY',
            });

            return {
              success: true,
              filename: sanitizedFilename,
              media: mediaItem,
            };
          } catch (err: any) {
            if (savedFile) {
              await storageService.delete(savedFile.storagePath).catch(() => {});
            }
            return {
              success: false,
              filename: sanitizedFilename,
              error: err.message || 'Upload failed',
            };
          }
        })();

        uploadPromises.push(uploadTask);
      });

      busboy.on('finish', async () => {
        try {
          const results = await Promise.all(uploadPromises);
          const successful = results.filter((r) => r.success);
          const failed = results.filter((r) => !r.success);

          res.status(successful.length > 0 ? 201 : 400).json({
            success: successful.length > 0,
            summary: {
              total: results.length,
              uploaded: successful.length,
              failed: failed.length,
            },
            results,
          });
        } catch (err: any) {
          res.status(500).json({ error: 'Error processing uploads', message: err.message });
        }
      });

      busboy.on('error', (err: any) => {
        res.status(500).json({ error: 'Busboy upload error', message: err.message });
      });

      req.pipe(busboy);
    } catch (err: any) {
      console.error('Error in uploadMedia:', err);
      res.status(500).json({ error: 'Failed to process media upload', message: err.message });
    }
  }

  /**
   * Safely deletes media from storage and Supabase database.
   */
  public static async deleteMedia(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ error: 'Media ID is required' });
      return;
    }

    try {
      const media = await supabaseService.getMediaById(id);
      if (!media) {
        res.status(404).json({ error: 'Media item not found' });
        return;
      }

      // First remove file from storage
      try {
        await storageService.delete(media.storagePath);
      } catch (err: any) {
        res.status(500).json({
          error: 'Storage deletion failed. Database record preserved.',
          details: err.message,
        });
        return;
      }

      // Then remove record from database
      await supabaseService.deleteMedia(id);

      res.status(200).json({
        success: true,
        message: 'Media deleted successfully',
        id,
      });
    } catch (err: any) {
      console.error('Error in deleteMedia:', err);
      res.status(500).json({
        error: 'Failed to delete media',
        message: err.message,
      });
    }
  }

  /**
   * Virtual streaming preview endpoint with Range support for video scrubbing.
   */
  public static async streamMedia(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const media = await supabaseService.getMediaById(id);
      if (!media) {
        res.status(404).json({ error: 'Media not found' });
        return;
      }

      const absolutePath = storageService.resolveSafePath(media.storagePath);
      if (!fs.existsSync(absolutePath)) {
        res.status(404).json({ error: 'Media file missing on storage disk' });
        return;
      }

      const stat = await fs.promises.stat(absolutePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = end - start + 1;

        const fileStream = fs.createReadStream(absolutePath, { start, end });
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize,
          'Content-Type': media.mimeType,
        });
        fileStream.pipe(res);
      } else {
        res.writeHead(200, {
          'Content-Length': fileSize,
          'Content-Type': media.mimeType,
        });
        fs.createReadStream(absolutePath).pipe(res);
      }
    } catch (err: any) {
      console.error('Error streaming media:', err);
      res.status(500).json({ error: 'Failed to stream media', message: err.message });
    }
  }
}
