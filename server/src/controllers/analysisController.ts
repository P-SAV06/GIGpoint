import { Request, Response } from 'express';
import { supabaseService } from '../services/supabase';

export class AnalysisController {
  /**
   * Retrieves all analyzed and ranked clips for a product.
   */
  public static async getProductAnalyses(req: Request, res: Response): Promise<void> {
    const { id: productId } = req.params;

    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    try {
      const product = await supabaseService.getProductById(productId);
      if (!product) {
        res.status(404).json({ error: `Product ${productId} not found` });
        return;
      }

      const analyses = await supabaseService.getClipAnalysesByProductId(productId);
      const activeJob = await supabaseService.getActiveJobForProduct(productId);

      res.status(200).json({
        success: true,
        productId,
        job: activeJob,
        analyses,
        totalClips: analyses.length,
      });
    } catch (err: any) {
      console.error('Error fetching clip analyses:', err);
      res.status(500).json({
        error: 'Failed to retrieve clip analyses',
        message: err.message,
      });
    }
  }
}
