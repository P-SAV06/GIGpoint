import { TechnicalMetrics, VisionMetrics, ScoringWeights, ClipAnalysis } from '../types';

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  technical: 0.30,          // 30%
  productVisibility: 0.25,  // 25%
  productProminence: 0.20,  // 20%
  composition: 0.15,        // 15%
  semanticUsefulness: 0.10, // 10%
};

export class ScoringEngine {
  private weights: ScoringWeights;

  constructor(weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS) {
    this.weights = weights;
  }

  /**
   * Calculates deterministic composite score from technical and vision metrics.
   * Returns a score from 0.0 to 100.0.
   */
  public calculateClipScore(
    tech: TechnicalMetrics,
    vision: VisionMetrics
  ): number {
    // Semantic usefulness is average of the 3 marketing suitabilities
    const semanticUsefulness =
      (vision.showcaseSuitability + vision.luxurySuitability + vision.offerSuitability) / 3;

    const weightedScore =
      tech.technicalScore * this.weights.technical +
      vision.productVisibilityScore * this.weights.productVisibility +
      vision.productProminenceScore * this.weights.productProminence +
      vision.compositionScore * this.weights.composition +
      semanticUsefulness * this.weights.semanticUsefulness;

    return Math.round(Math.min(100, Math.max(0, weightedScore)) * 10) / 10;
  }

  /**
   * Ranks an array of clip candidate analyses from highest to lowest score.
   */
  public rankClips<T extends { finalScore: number }>(clips: T[]): (T & { rank: number })[] {
    const sorted = [...clips].sort((a, b) => b.finalScore - a.finalScore);
    return sorted.map((clip, index) => ({
      ...clip,
      rank: index + 1,
    }));
  }
}

export const scoringEngine = new ScoringEngine();
