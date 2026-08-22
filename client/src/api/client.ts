export interface HardwareInfo {
  os: string;
  osArchitecture: string;
  cpu: string;
  totalRamGb: number;
  gpuName: string;
  gpuVramMb: number;
  nvidiaDriverVersion: string;
  cudaVersion: string;
}

export type StrategyType = 'SHOWCASE' | 'LUXURY' | 'OFFER';

export type VideoGenerationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type ShotType =
  | 'full_product'
  | 'medium_shot'
  | 'closeup'
  | 'detail_texture'
  | 'model_presentation'
  | 'environmental'
  | 'unclear';

export interface Product {
  id: string;
  productName: string;
  category: string;
  price: number;
  offer: string | null;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  media?: MediaItem[];
  activeJob?: ProcessingJob | null;
}

export interface MediaItem {
  id: string;
  productId: string;
  type: 'IMAGE' | 'VIDEO';
  storagePath: string;
  filename: string;
  mimeType: string;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  fileSizeBytes: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessingJob {
  id: string;
  productId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  currentStage: string;
  progress: number;
  retryCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface RepresentativeFrame {
  index: number;
  timestampSeconds: number;
  filePath: string;
  relativePath: string;
}

export interface ClipAnalysis {
  id: string;
  productId: string;
  mediaId: string;
  jobId: string | null;
  
  // Technical (OpenCV)
  sharpness: number;
  blurScore: number;
  brightness: number;
  exposureScore: number;
  contrast: number;
  technicalScore: number;

  // AI Vision
  productVisible: boolean;
  productVisibilityScore: number;
  productProminenceScore: number;
  compositionScore: number;
  shotType: ShotType;
  showcaseSuitability: number;
  luxurySuitability: number;
  offerSuitability: number;
  confidence: number;
  reason: string | null;

  // Final Ranking
  finalScore: number;
  rank: number | null;

  // Frames & Model Info
  representativeFrames: RepresentativeFrame[];
  frameCount: number;
  modelName: string;
  modelVersion: string | null;
  inferenceDevice: string;
  
  media?: MediaItem;
  createdAt: string;
  updatedAt: string;
}

export interface ClipSelection {
  clipId: string;
  mediaId: string;
  filename: string;
  order: number;
  startTime: number;
  endTime: number;
  duration: number;
  selectionReason: string;
  shotType: ShotType;
}

export interface TextOverlayConfig {
  id: string;
  text: string;
  type: string;
  position: string;
  startTime: number;
  endTime: number;
  stylePreset: string;
}

export interface CreativeStrategy {
  id: string;
  productId: string;
  strategyType: StrategyType;
  targetDurationSeconds: number;
  clipSelections: ClipSelection[];
  textOverlays: TextOverlayConfig[];
  transitionPreset: string;
  audioPreset: string;
  createdAt: string;
  updatedAt: string;
}

export interface RenderMetadata {
  fps: number;
  bitrateKbps: number;
  videoCodec: string;
  audioCodec: string;
  renderDurationMs: number;
  width: number;
  height: number;
  aspectRatio: string;
  intermediateClipCount: number;
}

export interface VideoGeneration {
  id: string;
  productId: string;
  strategyId: string | null;
  strategyType: StrategyType;
  status: VideoGenerationStatus;
  currentStage: string;
  progress: number;
  outputStoragePath: string | null;
  thumbnailStoragePath: string | null;
  durationSeconds: number | null;
  width: number;
  height: number;
  version: number;
  renderMetadata: RenderMetadata | null;
  errorCode: string | null;
  errorMessage: string | null;
  strategy?: CreativeStrategy;
  createdAt: string;
  completedAt: string | null;
  updatedAt: string;
}

const API_BASE = '/api';

export const api = {
  async getHardware(): Promise<HardwareInfo> {
    const res = await fetch(`${API_BASE}/system/hardware`);
    if (!res.ok) throw new Error('Failed to fetch hardware info');
    const data = await res.json();
    return data.hardware;
  },

  async getProducts(): Promise<Product[]> {
    const res = await fetch(`${API_BASE}/products`);
    if (!res.ok) throw new Error('Failed to fetch products');
    const data = await res.json();
    return data.data;
  },

  async getProduct(id: string): Promise<Product> {
    const res = await fetch(`${API_BASE}/products/${id}`);
    if (!res.ok) throw new Error('Failed to fetch product');
    const data = await res.json();
    return data.data;
  },

  async createProduct(input: {
    productName: string;
    category: string;
    price: number;
    offer?: string | null;
    description?: string | null;
  }): Promise<Product> {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data.details
        ? Object.values(data.details).flat().join(', ')
        : data.error || 'Failed to create product';
      throw new Error(msg);
    }
    return data.data;
  },

  uploadMediaWithProgress(
    productId: string,
    files: File[],
    onProgress: (percent: number) => void
  ): Promise<{ success: boolean; results: any[] }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();

      files.forEach((file) => {
        formData.append('media', file, file.name);
      });

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      });

      xhr.addEventListener('load', () => {
        try {
          const response = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(response);
          } else {
            reject(new Error(response.error || response.message || 'Upload failed'));
          }
        } catch {
          reject(new Error(`Upload failed with HTTP ${xhr.status}`));
        }
      });

      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.open('POST', `${API_BASE}/products/${productId}/media`);
      xhr.send(formData);
    });
  },

  async deleteMedia(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/media/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to delete media');
    }
  },

  async startProcessing(productId: string): Promise<{ success: boolean; job: ProcessingJob }> {
    const res = await fetch(`${API_BASE}/products/${productId}/process`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to start processing');
    }
    return data;
  },

  async startProcessingJob(productId: string): Promise<{ success: boolean; job: ProcessingJob }> {
    return this.startProcessing(productId);
  },

  async getJob(id: string): Promise<ProcessingJob> {
    const res = await fetch(`${API_BASE}/jobs/${id}`);
    if (!res.ok) throw new Error('Failed to fetch job');
    const data = await res.json();
    return data.job;
  },

  async getClipAnalyses(productId: string): Promise<{ analyses: ClipAnalysis[]; job: ProcessingJob | null }> {
    const res = await fetch(`${API_BASE}/products/${productId}/analyses`);
    if (!res.ok) throw new Error('Failed to fetch clip analyses');
    const data = await res.json();
    return { analyses: data.analyses || [], job: data.job || null };
  },

  // ===================== PHASE 3: VIDEO GENERATION API =====================

  async generateAllVideos(productId: string): Promise<{ success: boolean; videos: VideoGeneration[] }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generate-videos`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to generate videos');
    }
    return data;
  },

  async generateSingleStrategy(
    productId: string,
    strategyType: StrategyType
  ): Promise<{ success: boolean; video: VideoGeneration }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generate/${strategyType.toLowerCase()}`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Failed to regenerate ${strategyType} video`);
    }
    return data;
  },

  async getGeneratedVideos(
    productId: string
  ): Promise<{
    videos: VideoGeneration[];
    latestVideos: VideoGeneration[];
    strategies: CreativeStrategy[];
  }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generated-videos`);
    if (!res.ok) throw new Error('Failed to fetch generated videos');
    const data = await res.json();
    return {
      videos: data.videos || [],
      latestVideos: data.latestVideos || [],
      strategies: data.strategies || [],
    };
  },

  // ===================== PHASE 4: STATIC MARKETING CONTENT API =====================

  async generateAllMarketingContent(
    productId: string
  ): Promise<{ success: boolean; data: MarketingContentData }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generate-marketing-content`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to generate marketing content');
    }
    return data;
  },

  async generateSingleAsset(
    productId: string,
    assetType: MarketingAssetType
  ): Promise<{ success: boolean; asset: GeneratedMarketingAsset | GeneratedMarketingAsset[] }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generate-asset/${assetType.toLowerCase()}`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Failed to regenerate ${assetType}`);
    }
    return data;
  },

  async generateCopy(
    productId: string
  ): Promise<{ success: boolean; copy: MarketingCopy }> {
    const res = await fetch(`${API_BASE}/products/${productId}/generate-copy`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to regenerate copy');
    }
    return data;
  },

  async getMarketingContent(
    productId: string
  ): Promise<{ success: boolean; data: MarketingContentData }> {
    const res = await fetch(`${API_BASE}/products/${productId}/marketing-content`);
    if (!res.ok) throw new Error('Failed to fetch marketing content');
    const data = await res.json();
    return data;
  },

  // ===================== PHASE 5: QA & HUMAN APPROVAL =====================

  async runFullQa(productId: string): Promise<{ success: boolean; data: QaRun[] }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/run`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to run full QA');
    return data;
  },

  async getQaResults(
    productId: string
  ): Promise<{
    success: boolean;
    data: {
      readiness: ProductPublishStatusResponse;
      qaRuns: QaRun[];
      reviews: HumanReview[];
    };
  }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/results`);
    if (!res.ok) throw new Error('Failed to fetch QA results');
    const data = await res.json();
    return data;
  },

  async approveAsset(
    productId: string,
    assetId: string,
    assetType: string,
    reviewedBy?: string,
    notes?: string
  ): Promise<{ success: boolean; data: { review: HumanReview; readiness: ProductPublishStatusResponse } }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assetId, assetType, reviewedBy, notes }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to approve asset');
    return data;
  },

  async rejectAsset(
    productId: string,
    assetId: string,
    assetType: string,
    rejectionReason: string,
    rejectionCategory?: string,
    reviewerNotes?: string,
    reviewedBy?: string
  ): Promise<{ success: boolean; data: { review: HumanReview; readiness: ProductPublishStatusResponse } }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId,
        assetType,
        rejectionReason,
        rejectionCategory,
        reviewerNotes,
        reviewedBy,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to reject asset');
    return data;
  },

  async regenerateQaAsset(
    productId: string,
    assetId: string,
    assetType: string
  ): Promise<{ success: boolean; data: { newAsset: any; newQaRun: QaRun; readiness: ProductPublishStatusResponse } }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assetId, assetType }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to regenerate asset');
    return data;
  },

  async getPublishReadyStatus(productId: string): Promise<{ success: boolean; data: ProductPublishStatusResponse }> {
    const res = await fetch(`${API_BASE}/products/${productId}/qa/publish-ready`);
    if (!res.ok) throw new Error('Failed to fetch publish status');
    const data = await res.json();
    return data;
  },
};

export type MarketingAssetType = 'PRODUCT_POST' | 'OFFER_BANNER' | 'CAROUSEL_SLIDE';

export interface GeneratedMarketingAsset {
  id: string;
  productId: string;
  assetType: MarketingAssetType;
  carouselSlideNumber?: number | null;
  carouselId?: string | null;
  storagePath: string;
  width: number;
  height: number;
  format: string;
  status: 'READY' | 'FAILED';
  createdAt: string;
  updatedAt: string;
}

export interface MarketingCopy {
  id: string;
  productId: string;
  primaryCaption: string;
  shortCaption: string;
  cta: string;
  hashtags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketingContentData {
  productPost?: GeneratedMarketingAsset;
  offerBanner?: GeneratedMarketingAsset;
  carouselSlides: GeneratedMarketingAsset[];
  copy?: MarketingCopy;
  allAssets: GeneratedMarketingAsset[];
}

// Phase 5 QA Types
export type QaAssetType =
  | 'SHOWCASE_VIDEO'
  | 'LUXURY_VIDEO'
  | 'OFFER_VIDEO'
  | 'PRODUCT_POST'
  | 'OFFER_BANNER'
  | 'CAROUSEL_SLIDE'
  | 'MARKETING_COPY';

export type QaStatus = 'PASS' | 'FAIL' | 'NEEDS_REVIEW' | 'WARNING';
export type ReviewDecision = 'APPROVED' | 'REJECTED';
export type RejectionCategory =
  | 'PRICE_MISMATCH'
  | 'UNSUPPORTED_CLAIM'
  | 'VISUAL_DEFECT'
  | 'BAD_CROP'
  | 'UNREADABLE_TEXT'
  | 'BRAND_ISSUE'
  | 'OTHER';

export type PublishReadyStatus =
  | 'DRAFT'
  | 'GENERATED'
  | 'QA_RUNNING'
  | 'QA_FAILED'
  | 'NEEDS_REVIEW'
  | 'REJECTED'
  | 'APPROVED'
  | 'PUBLISH_READY';

export interface QaRun {
  id: string;
  productId: string;
  assetId: string;
  assetType: QaAssetType;
  version: number;
  status: QaStatus;
  overallScore: number;
  componentScores: {
    technicalQuality: number;
    contentAccuracy: number;
    ocrAccuracy: number;
    visualQuality: number;
    brandCompliance: number;
  };
  ocrResult: {
    detectedText: string[];
    matchedProductName: boolean;
    matchedPrice: boolean;
    matchedOffer: boolean;
    matchedCta: boolean;
    confidence: number;
    status: 'OCR_PASS' | 'OCR_FAIL' | 'OCR_UNCERTAIN';
  };
  factCheckResult: {
    verifiedClaims: string[];
    unsupportedClaims: string[];
    status: 'PASS' | 'FAIL' | 'WARNING';
    details?: string;
  };
  technicalChecks: {
    fileExists: boolean;
    canDecode: boolean;
    validDimensions: boolean;
    validDuration?: boolean;
    validCodec?: boolean;
    validAudio?: boolean;
  };
  visualChecks: {
    blurScore: number;
    cropScore: number;
    safeZoneCompliance: boolean;
    defectsDetected: string[];
  };
  brandChecks: {
    colorCompliance: boolean;
    logoPresent: boolean;
    typographyValid: boolean;
  };
  criticalFailures: string[];
  warnings: string[];
  createdAt: string;
  updatedAt: string;
}

export interface HumanReview {
  id: string;
  productId: string;
  assetId: string;
  assetType: string;
  qaRunId?: string | null;
  decision: ReviewDecision;
  rejectionReason?: string | null;
  rejectionCategory?: RejectionCategory | null;
  reviewerNotes?: string | null;
  reviewedBy: string;
  createdAt: string;
}

export interface ProductPublishStatusResponse {
  productId: string;
  publishReady: boolean;
  status: PublishReadyStatus;
  summary: {
    totalRequiredAssets: number;
    approvedAssets: number;
    rejectedAssets: number;
    pendingQaAssets: number;
    criticalFailuresCount: number;
  };
  assetEvaluations: {
    assetId: string;
    assetType: QaAssetType;
    version: number;
    qaRun?: QaRun | null;
    latestReview?: HumanReview | null;
    approved: boolean;
    hasCriticalFailure: boolean;
  }[];
}


