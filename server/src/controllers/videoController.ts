import { Request, Response } from 'express';
import fs from 'fs';
import { supabaseService } from '../services/supabase';
import { storageService } from '../services/storage';
import { videoGenerationWorker } from '../worker/videoGenerationWorker';
import { StrategyType } from '../types';

export const videoController = {
  async generateAllVideos(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      // Generate in background or synchronous wait
      const results = await videoGenerationWorker.generateAllVideosForProduct(id);
      res.status(200).json({ success: true, videos: results });
    } catch (err: any) {
      if (err.message?.includes('VIDEO_GENERATION_UNAVAILABLE')) {
        res.status(400).json({
          success: false,
          code: 'VIDEO_GENERATION_UNAVAILABLE',
          error: err.message,
        });
        return;
      }
      console.error('Error generating videos:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to generate videos' });
    }
  },

  async generateSingleStrategy(req: Request, res: Response): Promise<void> {
    try {
      const { id, strategyType } = req.params;
      const stratUpper = strategyType.toUpperCase() as StrategyType;

      if (!['SHOWCASE', 'LUXURY', 'OFFER'].includes(stratUpper)) {
        res.status(400).json({
          success: false,
          error: `Invalid strategy type: ${strategyType}. Must be SHOWCASE, LUXURY, or OFFER.`,
        });
        return;
      }

      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const result = await videoGenerationWorker.generateSingleStrategy(id, stratUpper);
      res.status(200).json({ success: true, video: result });
    } catch (err: any) {
      if (err.message?.includes('VIDEO_GENERATION_UNAVAILABLE')) {
        res.status(400).json({
          success: false,
          code: 'VIDEO_GENERATION_UNAVAILABLE',
          error: err.message,
        });
        return;
      }
      console.error('Error generating single strategy video:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to regenerate video',
      });
    }
  },

  async getGeneratedVideos(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const allVideos = await supabaseService.getVideoGenerationsByProductId(id);
      const latestVideos = await supabaseService.getLatestVideoGenerationsByProductId(id);
      const strategies = await supabaseService.getCreativeStrategiesByProductId(id);

      res.status(200).json({
        success: true,
        videos: allVideos,
        latestVideos,
        strategies,
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to fetch generated videos',
      });
    }
  },

  async streamGeneratedVideo(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const videoGen = await supabaseService.getVideoGenerationById(id);

      if (!videoGen || !videoGen.outputStoragePath) {
        res.status(404).json({ success: false, error: 'Generated video not found' });
        return;
      }

      const absolutePath = storageService.resolveSafePath(videoGen.outputStoragePath);
      if (!fs.existsSync(absolutePath)) {
        res.status(404).json({ success: false, error: 'Video file missing from storage' });
        return;
      }

      const stat = fs.statSync(absolutePath);
      const fileSize = stat.size;
      const range = req.headers.range;

      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunkSize = end - start + 1;
        const fileStream = fs.createReadStream(absolutePath, { start, end });

        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize,
          'Content-Type': 'video/mp4',
        });
        fileStream.pipe(res);
      } else {
        res.writeHead(200, {
          'Content-Length': fileSize,
          'Content-Type': 'video/mp4',
        });
        fs.createReadStream(absolutePath).pipe(res);
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  },

  async getThumbnail(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const videoGen = await supabaseService.getVideoGenerationById(id);

      if (!videoGen || !videoGen.thumbnailStoragePath) {
        res.status(404).json({ success: false, error: 'Thumbnail not found' });
        return;
      }

      const absolutePath = storageService.resolveSafePath(videoGen.thumbnailStoragePath);
      if (!fs.existsSync(absolutePath)) {
        res.status(404).json({ success: false, error: 'Thumbnail missing from disk' });
        return;
      }

      res.setHeader('Content-Type', 'image/jpeg');
      fs.createReadStream(absolutePath).pipe(res);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  },
};
