import { supabaseService } from './supabase';
import { qaService } from './qaService';
import { marketingAssetService } from './marketingAssetService';
import { videoGenerationWorker } from '../worker/videoGenerationWorker';
import { aiCopyService } from './aiCopyService';
import {
  HumanReview,
  QaAssetType,
  RejectionCategory,
  ProductPublishStatusResponse,
  PublishReadyStatus,
} from '../types';

export class ApprovalService {
  /**
   * Approves a single asset after verifying no critical failures block approval.
   */
  public async approveAsset(
    productId: string,
    assetId: string,
    assetType: QaAssetType,
    reviewedBy: string = 'Product Reviewer',
    notes?: string
  ): Promise<HumanReview> {
    const latestQa = await supabaseService.getLatestQaRunByAssetId(assetId);
    
    // Critical failure blocking rule
    if (latestQa && latestQa.criticalFailures && latestQa.criticalFailures.length > 0) {
      throw new Error(
        `CRITICAL_FAILURE_BLOCKING: Asset has ${latestQa.criticalFailures.length} unresolved critical failures (${latestQa.criticalFailures.join(', ')}). Approval blocked.`
      );
    }

    const review = await supabaseService.saveHumanReview({
      productId,
      assetId,
      assetType,
      qaRunId: latestQa?.id || null,
      decision: 'APPROVED',
      reviewerNotes: notes || 'Approved by reviewer after QA verification',
      reviewedBy,
    });

    // Check if product is now PUBLISH_READY
    await this.evaluateAndUpdateProductStatus(productId);
    return review;
  }

  /**
   * Rejects an asset with a structured category and reason.
   */
  public async rejectAsset(
    productId: string,
    assetId: string,
    assetType: QaAssetType,
    rejectionReason: string,
    rejectionCategory?: RejectionCategory,
    reviewerNotes?: string,
    reviewedBy: string = 'Product Reviewer'
  ): Promise<HumanReview> {
    const latestQa = await supabaseService.getLatestQaRunByAssetId(assetId);

    const review = await supabaseService.saveHumanReview({
      productId,
      assetId,
      assetType,
      qaRunId: latestQa?.id || null,
      decision: 'REJECTED',
      rejectionReason,
      rejectionCategory: rejectionCategory || 'OTHER',
      reviewerNotes: reviewerNotes || null,
      reviewedBy,
    });

    await this.evaluateAndUpdateProductStatus(productId);
    return review;
  }

  /**
   * Regenerates a single rejected asset, creates a new version, and runs QA on the new version.
   */
  public async regenerateRejectedAsset(
    productId: string,
    assetId: string,
    assetType: QaAssetType
  ): Promise<{ newAsset: any; newQaRun: any }> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    let newAsset: any = null;

    if (assetType === 'PRODUCT_POST') {
      newAsset = await marketingAssetService.generateSingleAsset(productId, 'PRODUCT_POST');
    } else if (assetType === 'OFFER_BANNER') {
      newAsset = await marketingAssetService.generateSingleAsset(productId, 'OFFER_BANNER');
    } else if (assetType === 'CAROUSEL_SLIDE') {
      newAsset = await marketingAssetService.generateSingleAsset(productId, 'CAROUSEL_SLIDE');
    } else if (assetType === 'MARKETING_COPY') {
      const copy = await aiCopyService.generateCopy(product);
      newAsset = await supabaseService.saveMarketingCopy(copy);
    } else if (assetType.includes('VIDEO')) {
      const stratType = assetType === 'LUXURY_VIDEO' ? 'LUXURY' : (assetType === 'OFFER_VIDEO' ? 'OFFER' : 'SHOWCASE');
      newAsset = await videoGenerationWorker.generateSingleStrategy(productId, stratType);
    }

    const newAssetId = Array.isArray(newAsset) ? newAsset[0]?.id : newAsset?.id;
    const newQaRun = await qaService.runSingleAssetQa(productId, newAssetId, assetType);

    await this.evaluateAndUpdateProductStatus(productId);
    return { newAsset, newQaRun };
  }

  /**
   * Evaluates complete publish-ready gate for a product.
   */
  public async checkPublishReadiness(productId: string): Promise<ProductPublishStatusResponse> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    const staticAssets = await supabaseService.getGeneratedAssetsByProductId(productId);
    const videos = await supabaseService.getVideoGenerationsByProductId(productId);
    const copy = await supabaseService.getMarketingCopyByProductId(productId);
    const latestReviews = await supabaseService.getLatestReviewsByProductId(productId);
    const allQaRuns = await supabaseService.getQaRunsByProductId(productId);

    const latestQaByAsset: Record<string, any> = {};
    for (const qr of allQaRuns) {
      if (!latestQaByAsset[qr.assetId]) {
        latestQaByAsset[qr.assetId] = qr;
      }
    }

    const assetEvaluations: any[] = [];
    let criticalFailuresCount = 0;
    let approvedAssets = 0;
    let rejectedAssets = 0;
    let pendingQaAssets = 0;

    // Evaluate Static Images
    for (const a of staticAssets) {
      const review = latestReviews[a.id];
      const qa = latestQaByAsset[a.id];
      const isApproved = review?.decision === 'APPROVED';
      const isRejected = review?.decision === 'REJECTED';
      const hasCrit = !!(qa && qa.criticalFailures && qa.criticalFailures.length > 0);

      if (hasCrit) criticalFailuresCount++;
      if (isApproved) approvedAssets++;
      if (isRejected) rejectedAssets++;
      if (!qa) pendingQaAssets++;

      assetEvaluations.push({
        assetId: a.id,
        assetType: a.assetType as QaAssetType,
        version: 1,
        qaRun: qa || null,
        latestReview: review || null,
        approved: isApproved,
        hasCriticalFailure: hasCrit,
      });
    }

    // Evaluate Videos
    for (const v of videos) {
      const review = latestReviews[v.id];
      const qa = latestQaByAsset[v.id];
      const isApproved = review?.decision === 'APPROVED';
      const isRejected = review?.decision === 'REJECTED';
      const hasCrit = !!(qa && qa.criticalFailures && qa.criticalFailures.length > 0);

      if (hasCrit) criticalFailuresCount++;
      if (isApproved) approvedAssets++;
      if (isRejected) rejectedAssets++;
      if (!qa) pendingQaAssets++;

      assetEvaluations.push({
        assetId: v.id,
        assetType: 'SHOWCASE_VIDEO' as QaAssetType,
        version: v.version,
        qaRun: qa || null,
        latestReview: review || null,
        approved: isApproved,
        hasCriticalFailure: hasCrit,
      });
    }

    // Evaluate Copy
    if (copy) {
      const review = latestReviews[copy.id];
      const qa = latestQaByAsset[copy.id];
      const isApproved = review?.decision === 'APPROVED';
      const isRejected = review?.decision === 'REJECTED';
      const hasCrit = !!(qa && qa.criticalFailures && qa.criticalFailures.length > 0);

      if (hasCrit) criticalFailuresCount++;
      if (isApproved) approvedAssets++;
      if (isRejected) rejectedAssets++;
      if (!qa) pendingQaAssets++;

      assetEvaluations.push({
        assetId: copy.id,
        assetType: 'MARKETING_COPY' as QaAssetType,
        version: 1,
        qaRun: qa || null,
        latestReview: review || null,
        approved: isApproved,
        hasCriticalFailure: hasCrit,
      });
    }

    const totalRequiredAssets = assetEvaluations.length;
    const isPublishReady =
      totalRequiredAssets > 0 &&
      approvedAssets === totalRequiredAssets &&
      criticalFailuresCount === 0 &&
      rejectedAssets === 0;

    let overallStatus: PublishReadyStatus = 'NEEDS_REVIEW';
    if (criticalFailuresCount > 0) overallStatus = 'QA_FAILED';
    else if (rejectedAssets > 0) overallStatus = 'REJECTED';
    else if (isPublishReady) overallStatus = 'PUBLISH_READY';
    else if (approvedAssets > 0) overallStatus = 'APPROVED';

    return {
      productId,
      publishReady: isPublishReady,
      status: overallStatus,
      summary: {
        totalRequiredAssets,
        approvedAssets,
        rejectedAssets,
        pendingQaAssets,
        criticalFailuresCount,
      },
      assetEvaluations,
    };
  }

  private async evaluateAndUpdateProductStatus(productId: string): Promise<void> {
    try {
      const res = await this.checkPublishReadiness(productId);
      if (res.publishReady) {
        await supabaseService.updateProductStatus(productId, 'PUBLISH_READY');
      }
    } catch (err: any) {
      console.warn('[ApprovalService] Could not update product status:', err.message);
    }
  }
}

export const approvalService = new ApprovalService();
