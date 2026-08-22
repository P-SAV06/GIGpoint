import { Request, Response } from 'express';
import { supabaseService } from '../services/supabase';

export class JobController {
  /**
   * Validates product, media, and initiates processing job.
   * Prevents duplicate active jobs with HTTP 409 Conflict.
   */
  public static async startProcessing(req: Request, res: Response): Promise<void> {
    const { id: productId } = req.params;

    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    try {
      // 1. Verify product exists
      const product = await supabaseService.getProductById(productId);
      if (!product) {
        res.status(404).json({ error: `Product with ID ${productId} not found` });
        return;
      }

      // 2. Verify active job does not exist
      const existingJob = await supabaseService.getActiveJobForProduct(productId);
      if (existingJob) {
        res.status(409).json({
          error: 'An active processing job already exists for this product',
          job: existingJob,
        });
        return;
      }

      // 3. Verify media requirements (any valid image or video)
      const mediaList = await supabaseService.getMediaByProductId(productId);
      const readyMedia = mediaList.filter((m) => m.status === 'READY');
      if (readyMedia.length === 0) {
        res.status(400).json({
          error: 'Add at least one image or video to continue.',
        });
        return;
      }


      // 4. Create ProcessingJob (status: PENDING, currentStage: QUEUED, progress: 0)
      const job = await supabaseService.createProcessingJob(productId);

      // 5. Update product status
      await supabaseService.updateProductStatus(productId, 'READY_FOR_PROCESSING');

      res.status(201).json({
        success: true,
        message: 'Processing job created successfully and queued',
        job,
      });
    } catch (err: any) {
      if (err.message === 'DUPLICATE_ACTIVE_JOB' || err.message?.includes('duplicate key value')) {
        res.status(409).json({
          error: 'An active processing job already exists for this product',
        });
        return;
      }
      console.error('Error starting processing:', err);
      res.status(500).json({
        error: 'Failed to start processing job',
        message: err.message,
      });
    }
  }

  /**
   * Retrieves processing job by ID.
   */
  public static async getJobById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ error: 'Job ID is required' });
      return;
    }

    try {
      const job = await supabaseService.getJobById(id);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }

      res.status(200).json({
        success: true,
        job,
      });
    } catch (err: any) {
      console.error('Error getting job:', err);
      res.status(500).json({
        error: 'Failed to retrieve job',
        message: err.message,
      });
    }
  }
}
