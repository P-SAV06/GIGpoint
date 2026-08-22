import { Request, Response } from 'express';
import { qaService } from '../services/qaService';
import { approvalService } from '../services/approvalService';
import { supabaseService } from '../services/supabase';
import { QaAssetType, RejectionCategory } from '../types';

export const qaController = {
  async runFullQa(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const qaRuns = await qaService.runFullProductQa(id);
      res.status(200).json({ success: true, data: qaRuns });
    } catch (err: any) {
      console.error('[QaController] Error running full QA:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to run QA' });
    }
  },

  async getQaResults(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const readiness = await approvalService.checkPublishReadiness(id);
      const qaRuns = await supabaseService.getQaRunsByProductId(id);
      const reviews = await supabaseService.getHumanReviewsByProductId(id);

      res.status(200).json({
        success: true,
        data: {
          readiness,
          qaRuns,
          reviews,
        },
      });
    } catch (err: any) {
      console.error('[QaController] Error getting QA results:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to get QA results' });
    }
  },

  async approveAsset(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { assetId, assetType, reviewedBy, notes } = req.body;

      if (!assetId || !assetType) {
        res.status(400).json({ success: false, error: 'Missing assetId or assetType' });
        return;
      }

      const review = await approvalService.approveAsset(
        id,
        assetId,
        assetType as QaAssetType,
        reviewedBy,
        notes
      );

      const readiness = await approvalService.checkPublishReadiness(id);
      res.status(200).json({ success: true, data: { review, readiness } });
    } catch (err: any) {
      console.error('[QaController] Error approving asset:', err);
      const statusCode = err.message.includes('CRITICAL_FAILURE_BLOCKING') ? 400 : 500;
      res.status(statusCode).json({ success: false, error: err.message || 'Failed to approve asset' });
    }
  },

  async rejectAsset(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { assetId, assetType, rejectionReason, rejectionCategory, reviewerNotes, reviewedBy } = req.body;

      if (!assetId || !assetType || !rejectionReason) {
        res.status(400).json({
          success: false,
          error: 'Missing assetId, assetType, or rejectionReason',
        });
        return;
      }

      const review = await approvalService.rejectAsset(
        id,
        assetId,
        assetType as QaAssetType,
        rejectionReason,
        rejectionCategory as RejectionCategory,
        reviewerNotes,
        reviewedBy
      );

      const readiness = await approvalService.checkPublishReadiness(id);
      res.status(200).json({ success: true, data: { review, readiness } });
    } catch (err: any) {
      console.error('[QaController] Error rejecting asset:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to reject asset' });
    }
  },

  async regenerateAsset(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { assetId, assetType } = req.body;

      if (!assetId || !assetType) {
        res.status(400).json({ success: false, error: 'Missing assetId or assetType' });
        return;
      }

      const result = await approvalService.regenerateRejectedAsset(
        id,
        assetId,
        assetType as QaAssetType
      );

      const readiness = await approvalService.checkPublishReadiness(id);
      res.status(200).json({ success: true, data: { ...result, readiness } });
    } catch (err: any) {
      console.error('[QaController] Error regenerating asset:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to regenerate asset' });
    }
  },

  async getPublishReadyStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const readiness = await approvalService.checkPublishReadiness(id);
      res.status(200).json({ success: true, data: readiness });
    } catch (err: any) {
      console.error('[QaController] Error checking publish readiness:', err);
      res.status(500).json({ success: false, error: err.message || 'Failed to check publish status' });
    }
  },
};
