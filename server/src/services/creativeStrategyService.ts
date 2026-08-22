import { v4 as uuidv4 } from 'uuid';
import {
  Product,
  ClipAnalysis,
  CreativeStrategy,
  StrategyType,
  ClipSelection,
  TextOverlayConfig,
  TransitionPreset,
  AudioPreset,
} from '../types';

export class CreativeStrategyService {
  /**
   * Generates all 3 creative strategies for a product based on Phase 2 clip intelligence.
   */
  public generateAllStrategies(
    product: Product,
    analyses: ClipAnalysis[]
  ): CreativeStrategy[] {
    if (!analyses || analyses.length === 0) {
      throw new Error('Cannot generate creative strategies: No Phase 2 clip analyses found');
    }

    return [
      this.generateShowcaseStrategy(product, analyses),
      this.generateLuxuryStrategy(product, analyses),
      this.generateOfferStrategy(product, analyses),
    ];
  }

  /**
   * Generates a SHOWCASE Strategy: Clean product presentation.
   */
  public generateShowcaseStrategy(
    product: Product,
    analyses: ClipAnalysis[]
  ): CreativeStrategy {
    // 1. Sort by Showcase suitability, then product visibility
    const sorted = [...analyses].sort((a, b) => {
      if (b.showcaseSuitability !== a.showcaseSuitability) {
        return b.showcaseSuitability - a.showcaseSuitability;
      }
      return b.productVisibilityScore - a.productVisibilityScore;
    });

    const targetTotalDuration = 15.0;
    const clipCount = Math.min(Math.max(sorted.length, 1), 4);
    const clipDuration = Number((targetTotalDuration / clipCount).toFixed(2));

    const selectedClips: ClipSelection[] = [];
    const usedIds = new Set<string>();

    for (let i = 0; i < clipCount; i++) {
      // Pick unique clip if possible, else strongest available
      let candidate = sorted.find((c) => !usedIds.has(c.id));
      if (!candidate) candidate = sorted[i % sorted.length];
      usedIds.add(candidate.id);

      const order = i + 1;
      let selectionReason = 'Clear product presentation with high visibility';
      if (order === 1) selectionReason = 'Opening hero shot establishing product identity';
      else if (order === 2) selectionReason = 'Medium presentation showcasing drape and scale';
      else if (order === 3) selectionReason = 'Detail shot capturing fine craftsmanship';
      else if (order === 4) selectionReason = 'Strong final hero shot for impactful conclusion';

      selectedClips.push({
        clipId: candidate.id,
        mediaId: candidate.mediaId,
        filename: candidate.media?.filename || `clip_${candidate.id.slice(0, 6)}.mp4`,
        order,
        startTime: 0,
        endTime: clipDuration,
        duration: clipDuration,
        selectionReason,
        shotType: candidate.shotType,
        cropConfig: {
          cropWidth: 1080,
          cropHeight: 1920,
          cropX: 0,
          cropY: 0,
          scaleWidth: 1080,
          scaleHeight: 1920,
        },
      });
    }

    const textOverlays: TextOverlayConfig[] = [
      {
        id: uuidv4(),
        text: product.productName,
        type: 'PRODUCT_NAME',
        position: 'BOTTOM_CARD',
        startTime: 1.0,
        endTime: targetTotalDuration - 0.5,
        stylePreset: 'SHOWCASE_HERO',
      },
      {
        id: uuidv4(),
        text: product.category,
        type: 'BRAND',
        position: 'TOP_BANNER',
        startTime: 0.5,
        endTime: targetTotalDuration - 0.5,
        stylePreset: 'SHOWCASE_HERO',
      },
    ];

    if (product.price) {
      textOverlays.push({
        id: uuidv4(),
        text: `Rs. ${product.price.toLocaleString()}`,
        type: 'PRICE',
        position: 'BOTTOM_CARD',
        startTime: 2.0,
        endTime: targetTotalDuration - 0.5,
        stylePreset: 'SHOWCASE_HERO',
      });
    }

    return {
      id: uuidv4(),
      productId: product.id,
      strategyType: 'SHOWCASE',
      targetDurationSeconds: targetTotalDuration,
      clipSelections: selectedClips,
      textOverlays,
      transitionPreset: 'clean_cut',
      audioPreset: 'ambient_mix',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generates a LUXURY Strategy: Elegant, premium aesthetic.
   */
  public generateLuxuryStrategy(
    product: Product,
    analyses: ClipAnalysis[]
  ): CreativeStrategy {
    // 1. Sort by Luxury suitability, then composition score
    const sorted = [...analyses].sort((a, b) => {
      if (b.luxurySuitability !== a.luxurySuitability) {
        return b.luxurySuitability - a.luxurySuitability;
      }
      return b.compositionScore - a.compositionScore;
    });

    const targetTotalDuration = 15.0;
    const clipCount = Math.min(Math.max(sorted.length, 1), 3); // Slower, more elegant pacing (3 clips of 5s)
    const clipDuration = Number((targetTotalDuration / clipCount).toFixed(2));

    const selectedClips: ClipSelection[] = [];
    const usedIds = new Set<string>();

    for (let i = 0; i < clipCount; i++) {
      let candidate = sorted.find((c) => !usedIds.has(c.id));
      if (!candidate) candidate = sorted[i % sorted.length];
      usedIds.add(candidate.id);

      const order = i + 1;
      let selectionReason = 'Aesthetic composition emphasizing premium texture';
      if (order === 1) selectionReason = 'Atmospheric opening visual with smooth motion';
      else if (order === 2) selectionReason = 'Detailed weave/texture highlight with rich lighting';
      else if (order === 3) selectionReason = 'Hero final silhouette with elegant finish';

      selectedClips.push({
        clipId: candidate.id,
        mediaId: candidate.mediaId,
        filename: candidate.media?.filename || `clip_${candidate.id.slice(0, 6)}.mp4`,
        order,
        startTime: 0,
        endTime: clipDuration,
        duration: clipDuration,
        selectionReason,
        shotType: candidate.shotType,
        cropConfig: {
          cropWidth: 1080,
          cropHeight: 1920,
          cropX: 0,
          cropY: 0,
          scaleWidth: 1080,
          scaleHeight: 1920,
        },
      });
    }

    const textOverlays: TextOverlayConfig[] = [
      {
        id: uuidv4(),
        text: product.productName,
        type: 'PRODUCT_NAME',
        position: 'BOTTOM_CARD',
        startTime: 2.0,
        endTime: targetTotalDuration - 1.0,
        stylePreset: 'LUXURY_MINIMAL',
      },
    ];

    if (product.price) {
      textOverlays.push({
        id: uuidv4(),
        text: `Rs. ${product.price.toLocaleString()}`,
        type: 'PRICE',
        position: 'BOTTOM_CARD',
        startTime: 3.0,
        endTime: targetTotalDuration - 1.0,
        stylePreset: 'LUXURY_MINIMAL',
      });
    }

    return {
      id: uuidv4(),
      productId: product.id,
      strategyType: 'LUXURY',
      targetDurationSeconds: targetTotalDuration,
      clipSelections: selectedClips,
      textOverlays,
      transitionPreset: 'crossfade',
      audioPreset: 'ambient_mix',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generates an OFFER Strategy: High-impact promotional video with verified offer & price.
   */
  public generateOfferStrategy(
    product: Product,
    analyses: ClipAnalysis[]
  ): CreativeStrategy {
    // 1. Sort by Offer suitability, then product prominence
    const sorted = [...analyses].sort((a, b) => {
      if (b.offerSuitability !== a.offerSuitability) {
        return b.offerSuitability - a.offerSuitability;
      }
      return b.productProminenceScore - a.productProminenceScore;
    });

    const targetTotalDuration = 15.0;
    const clipCount = Math.min(Math.max(sorted.length, 1), 4);
    const clipDuration = Number((targetTotalDuration / clipCount).toFixed(2));

    const selectedClips: ClipSelection[] = [];
    const usedIds = new Set<string>();

    for (let i = 0; i < clipCount; i++) {
      let candidate = sorted.find((c) => !usedIds.has(c.id));
      if (!candidate) candidate = sorted[i % sorted.length];
      usedIds.add(candidate.id);

      const order = i + 1;
      let selectionReason = 'High visual prominence leaving optimal framing for promotional overlays';
      if (order === 1) selectionReason = 'Dynamic intro capturing viewer attention immediately';
      else if (order === 2) selectionReason = 'Strongest product shot presenting core value';
      else if (order === 3) selectionReason = 'Supporting detail highlighting quality features';
      else if (order === 4) selectionReason = 'Offer-focused ending with clear call-to-action space';

      selectedClips.push({
        clipId: candidate.id,
        mediaId: candidate.mediaId,
        filename: candidate.media?.filename || `clip_${candidate.id.slice(0, 6)}.mp4`,
        order,
        startTime: 0,
        endTime: clipDuration,
        duration: clipDuration,
        selectionReason,
        shotType: candidate.shotType,
        cropConfig: {
          cropWidth: 1080,
          cropHeight: 1920,
          cropX: 0,
          cropY: 0,
          scaleWidth: 1080,
          scaleHeight: 1920,
        },
      });
    }

    const textOverlays: TextOverlayConfig[] = [
      {
        id: uuidv4(),
        text: product.productName,
        type: 'PRODUCT_NAME',
        position: 'BOTTOM_CARD',
        startTime: 0.5,
        endTime: targetTotalDuration,
        stylePreset: 'OFFER_FLASH',
      },
    ];

    if (product.offer) {
      textOverlays.push({
        id: uuidv4(),
        text: product.offer,
        type: 'OFFER',
        position: 'TOP_BANNER',
        startTime: 0.5,
        endTime: targetTotalDuration,
        stylePreset: 'OFFER_FLASH',
      });
    }

    if (product.price) {
      textOverlays.push({
        id: uuidv4(),
        text: `Rs. ${product.price.toLocaleString()}`,
        type: 'PRICE',
        position: 'BOTTOM_CARD',
        startTime: 1.0,
        endTime: targetTotalDuration,
        stylePreset: 'OFFER_FLASH',
      });
    }

    return {
      id: uuidv4(),
      productId: product.id,
      strategyType: 'OFFER',
      targetDurationSeconds: targetTotalDuration,
      clipSelections: selectedClips,
      textOverlays,
      transitionPreset: 'clean_cut',
      audioPreset: 'ambient_mix',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

export const creativeStrategyService = new CreativeStrategyService();
