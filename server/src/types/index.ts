export type MediaType = 'IMAGE' | 'VIDEO';

export type ProductStatus = 'DRAFT' | 'READY_FOR_PROCESSING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export type JobStage =
  | 'QUEUED'
  | 'EXTRACTING_FRAMES'
  | 'TECHNICAL_ANALYSIS'
  | 'AI_ANALYSIS'
  | 'SCORING'
  | 'RANKING'
  | 'ANALYSIS_COMPLETE'
  | 'FAILED';

export type StrategyType = 'SHOWCASE' | 'LUXURY' | 'OFFER';

export type VideoGenerationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type VideoGenerationStage =
  | 'STRATEGY_GENERATION'
  | 'CLIP_SELECTION'
  | 'COMPOSITION'
  | 'RENDERING'
  | 'COMPLETED'
  | 'FAILED';

export type TransitionPreset = 'clean_cut' | 'crossfade' | 'fade_black';

export type AudioPreset = 'ambient_mix' | 'source_audio' | 'none';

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
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  productId: string;
  type: MediaType;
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
  status: JobStatus;
  currentStage: JobStage | string;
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

export interface TechnicalMetrics {
  sharpness: number;        // 0-100 (Laplacian variance)
  blurScore: number;        // 0-100 (inverse blur)
  brightness: number;       // 0-100 (mean luminance)
  exposureScore: number;    // 0-100 (shadow & highlight balance)
  contrast: number;         // 0-100 (RMS contrast)
  technicalScore: number;   // 0-100 composite
}

export interface VisionMetrics {
  productVisible: boolean;
  productVisibilityScore: number;  // 0-100
  productProminenceScore: number;  // 0-100
  compositionScore: number;        // 0-100
  shotType: ShotType;
  showcaseSuitability: number;     // 0-100
  luxurySuitability: number;       // 0-100
  offerSuitability: number;        // 0-100
  confidence: number;              // 0-100
  reason: string;
}

export interface ClipAnalysis {
  id: string;
  productId: string;
  mediaId: string;
  jobId: string | null;
  
  // Technical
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

export interface ScoringWeights {
  technical: number;         // default 0.30
  productVisibility: number; // default 0.25
  productProminence: number; // default 0.20
  composition: number;       // default 0.15
  semanticUsefulness: number;// default 0.10
}

export interface CropConfig {
  cropWidth: number;
  cropHeight: number;
  cropX: number;
  cropY: number;
  scaleWidth: number;  // target 1080
  scaleHeight: number; // target 1920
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
  cropConfig?: CropConfig;
}

export interface TextOverlayConfig {
  id: string;
  text: string;
  type: 'PRODUCT_NAME' | 'PRICE' | 'OFFER' | 'BRAND';
  position: 'TOP_BANNER' | 'BOTTOM_CARD' | 'CENTER_BADGE' | 'LOWER_THIRD';
  startTime: number;
  endTime: number;
  stylePreset: 'SHOWCASE_HERO' | 'LUXURY_MINIMAL' | 'OFFER_FLASH';
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  backgroundColor?: string;
}

export interface CreativeStrategy {
  id: string;
  productId: string;
  strategyType: StrategyType;
  targetDurationSeconds: number;
  clipSelections: ClipSelection[];
  textOverlays: TextOverlayConfig[];
  transitionPreset: TransitionPreset;
  audioPreset: AudioPreset;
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
  currentStage: VideoGenerationStage | string;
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

export interface CreateProductInput {
  productName: string;
  category: string;
  price: number;
  offer?: string | null;
  description?: string | null;
}

export interface MediaUploadResult {
  success: boolean;
  media?: MediaItem;
  filename: string;
  error?: string;
}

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

// ===================== PHASE 4: STATIC MARKETING CONTENT =====================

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

export interface MarketingContentPackage {
  productPost?: GeneratedMarketingAsset;
  offerBanner?: GeneratedMarketingAsset;
  carouselSlides: GeneratedMarketingAsset[];
  copy?: MarketingCopy;
}

// ===================== PHASE 5: QA, HUMAN APPROVAL & PUBLISH-READY GATE =====================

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

export interface QaComponentScores {
  technicalQuality: number; // 0-100
  contentAccuracy: number;  // 0-100
  ocrAccuracy: number;      // 0-100
  visualQuality: number;    // 0-100
  brandCompliance: number;  // 0-100
}

export interface OcrCheckResult {
  detectedText: string[];
  matchedProductName: boolean;
  matchedPrice: boolean;
  matchedOffer: boolean;
  matchedCta: boolean;
  confidence: number;
  status: 'OCR_PASS' | 'OCR_FAIL' | 'OCR_UNCERTAIN';
  rawMatches?: Record<string, any>;
}

export interface FactCheckResult {
  verifiedClaims: string[];
  unsupportedClaims: string[];
  status: 'PASS' | 'FAIL' | 'WARNING';
  details?: string;
}

export interface TechnicalChecks {
  fileExists: boolean;
  canDecode: boolean;
  validDimensions: boolean;
  validDuration?: boolean;
  validCodec?: boolean;
  validAudio?: boolean;
}

export interface VisualChecks {
  blurScore: number;
  cropScore: number;
  safeZoneCompliance: boolean;
  defectsDetected: string[];
}

export interface BrandChecks {
  colorCompliance: boolean;
  logoPresent: boolean;
  typographyValid: boolean;
}

export interface QaRun {
  id: string;
  productId: string;
  assetId: string;
  assetType: QaAssetType;
  version: number;
  status: QaStatus;
  overallScore: number;
  componentScores: QaComponentScores;
  ocrResult: OcrCheckResult;
  factCheckResult: FactCheckResult;
  technicalChecks: TechnicalChecks;
  visualChecks: VisualChecks;
  brandChecks: BrandChecks;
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


