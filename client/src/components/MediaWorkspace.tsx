import React, { useState, useEffect } from 'react';
import {
  Product,
  MediaItem,
  api,
  ProcessingJob,
  ClipAnalysis,
  VideoGeneration,
  CreativeStrategy,
  MarketingContentData,
} from '../api/client';
import { MediaUploadZone } from './MediaUploadZone';
import { MediaCard } from './MediaCard';
import { MediaPreviewModal } from './MediaPreviewModal';
import { ProcessingProgressStepper } from './ProcessingProgressStepper';
import { AnalysisDashboard } from './AnalysisDashboard';
import { VideoGenerationDashboard } from './VideoGenerationDashboard';
import { MarketingContentDashboard } from './MarketingContentDashboard';
import { QaReviewDashboard } from './QaReviewDashboard';
import {
  Sparkles,
  Film,
  Image as ImageIcon,
  PlayCircle,
  AlertCircle,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  Loader2,
  Award,
  RefreshCw,
  Video,
} from 'lucide-react';

interface MediaWorkspaceProps {
  product: Product;
  onRefreshProduct: () => void;
}

export const MediaWorkspace: React.FC<MediaWorkspaceProps> = ({
  product,
  onRefreshProduct,
}) => {
  const [selectedMediaForPreview, setSelectedMediaForPreview] = useState<MediaItem | null>(null);
  const [isStartingProcess, setIsStartingProcess] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);
  const [processSuccessMessage, setProcessSuccessMessage] = useState<string | null>(null);
  const [analyses, setAnalyses] = useState<ClipAnalysis[]>([]);
  const [generatedVideos, setGeneratedVideos] = useState<VideoGeneration[]>([]);
  const [strategies, setStrategies] = useState<CreativeStrategy[]>([]);
  const [marketingContent, setMarketingContent] = useState<MarketingContentData | null>(null);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);

  const mediaList = product.media || [];
  const videoCount = mediaList.filter((m) => m.type === 'VIDEO').length;
  const imageCount = mediaList.filter((m) => m.type === 'IMAGE').length;
  const hasVideo = videoCount > 0;
  const hasImages = imageCount > 0;
  const hasAnyMedia = mediaList.length > 0;
  const activeJob = product.activeJob;

  // Fetch clip analyses, generated videos, and marketing content
  const loadData = async () => {
    try {
      setLoadingAnalyses(true);
      const data = await api.getClipAnalyses(product.id);
      setAnalyses(data.analyses);

      const videoData = await api.getGeneratedVideos(product.id);
      setGeneratedVideos(videoData.latestVideos);
      setStrategies(videoData.strategies);

      const mData = await api.getMarketingContent(product.id);
      setMarketingContent(mData.data);
    } catch (err) {
      console.error('Failed to load workspace data:', err);
    } finally {
      setLoadingAnalyses(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [product.id, activeJob?.status, activeJob?.currentStage]);

  // Polling while job is active
  useEffect(() => {
    if (activeJob && (activeJob.status === 'PENDING' || activeJob.status === 'PROCESSING')) {
      const interval = setInterval(() => {
        onRefreshProduct();
        loadData();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [activeJob?.status, activeJob?.currentStage]);

  const handleDeleteMedia = async (mediaId: string) => {
    try {
      await api.deleteMedia(mediaId);
      onRefreshProduct();
      loadData();
    } catch (err: any) {
      alert(`Failed to delete media: ${err.message}`);
    }
  };

  const handleStartProcessing = async () => {
    if (!hasAnyMedia) {
      setProcessError('Add at least one image or video to continue.');
      return;
    }

    setProcessError(null);
    setProcessSuccessMessage(null);
    setIsStartingProcess(true);

    try {
      await api.startProcessing(product.id);
      setProcessSuccessMessage('AI analysis pipeline initialized!');
      onRefreshProduct();
      loadData();
    } catch (err: any) {
      setProcessError(err.message || 'Failed to start processing job');
    } finally {
      setIsStartingProcess(false);
    }
  };

  const isJobActive = !!(activeJob && (activeJob.status === 'PENDING' || activeJob.status === 'PROCESSING'));

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-y-auto bg-studio-950">
      {/* Product Summary Header Banner */}
      <div className="bg-studio-900/90 border-b border-studio-800 p-6 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-3">
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                {product.productName}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-950 text-brand-300 border border-brand-800/80">
                {product.category}
              </span>
              {product.offer && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-950 text-amber-300 border border-amber-800/80">
                  {product.offer}
                </span>
              )}
            </div>

            <div className="flex items-center space-x-4 text-xs text-studio-400">
              <span className="font-mono text-studio-200 text-sm font-bold">
                ₹{product.price.toLocaleString()}
              </span>
              <span>•</span>
              <span className="font-mono text-studio-500">ID: {product.id}</span>
              {product.description && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-lg text-studio-400">{product.description}</span>
                </>
              )}
            </div>
          </div>

          {/* Asset & Analysis Stats Counters */}
          <div className="flex items-center space-x-3 flex-wrap gap-2">
            <div className="px-3.5 py-2 rounded-lg bg-studio-950 border border-studio-800 flex items-center space-x-2 text-xs">
              <ImageIcon className="w-4 h-4 text-purple-400" />
              <span className="font-mono font-bold text-white">{imageCount}</span>
              <span className="text-studio-400">Images</span>
            </div>

            <div className="px-3.5 py-2 rounded-lg bg-studio-950 border border-studio-800 flex items-center space-x-2 text-xs">
              <Film className="w-4 h-4 text-brand-400" />
              <span className="font-mono font-bold text-white">{videoCount}</span>
              <span className="text-studio-400">Videos</span>
            </div>

            {analyses.length > 0 && (
              <div className="px-3.5 py-2 rounded-lg bg-brand-950/60 border border-brand-800/60 flex items-center space-x-2 text-xs text-brand-300">
                <Award className="w-4 h-4 text-brand-400" />
                <span className="font-mono font-bold text-white">{analyses.length}</span>
                <span>Analyzed</span>
              </div>
            )}

            {generatedVideos.length > 0 && (
              <div className="px-3.5 py-2 rounded-lg bg-emerald-950/60 border border-emerald-800/60 flex items-center space-x-2 text-xs text-emerald-300">
                <Video className="w-4 h-4 text-emerald-400" />
                <span className="font-mono font-bold text-white">{generatedVideos.length}</span>
                <span>Rendered (9:16)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace Content */}
      <div className="max-w-7xl mx-auto w-full p-6 space-y-8 flex-1">
        {/* Processing Stepper & Status Banner */}
        {activeJob && <ProcessingProgressStepper job={activeJob} />}

        {/* Action / Notification Banners */}
        {processError && (
          <div className="p-3 rounded-lg bg-red-950/70 border border-red-800 text-red-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{processError}</span>
          </div>
        )}

        {processSuccessMessage && (
          <div className="p-3 rounded-lg bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{processSuccessMessage}</span>
          </div>
        )}

        {/* Phase 5: QA, Human Approval & Publish-Ready Gate Workspace */}
        {analyses.length > 0 && (
          <section className="space-y-4">
            <QaReviewDashboard
              product={product}
              onRefresh={loadData}
            />
          </section>
        )}

        {/* Phase 4: Static Marketing Content Dashboard (Product Post, Offer Banner, Carousel, Copy) */}
        {analyses.length > 0 && (
          <section className="space-y-4">
            <MarketingContentDashboard
              product={product}
              contentData={marketingContent}
              onRefresh={loadData}
            />
          </section>
        )}

        {/* Phase 3: Creative Strategy & 9:16 Video Generation Dashboard */}
        {analyses.length > 0 && (
          <section className="space-y-4">
            <VideoGenerationDashboard
              product={product}
              generatedVideos={generatedVideos}
              strategies={strategies}
              onRefresh={loadData}
            />
          </section>
        )}

        {/* Phase 2: AI Clip Intelligence Dashboard */}
        {analyses.length > 0 && (
          <section className="space-y-4">
            <AnalysisDashboard analyses={analyses} />
          </section>
        )}

        {/* Start / Re-run Processing Action Section */}
        <div className="p-6 bg-studio-900 border border-studio-800 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-white">
              {analyses.length > 0 ? 'Re-run AI Media Intelligence Analysis' : 'Ready for AI Media Intelligence'}
            </h4>
            <p className="text-xs text-studio-400 mt-0.5">
              {isJobActive
                ? `Pipeline currently running (${activeJob.currentStage} ${activeJob.progress}%)...`
                : hasAnyMedia
                ? 'Analyzes all uploaded media, runs OpenCV technical quality analysis, and evaluates AI vision ranking.'
                : 'Add at least one image or video to begin AI processing.'}
            </p>
            {/* Available Outputs Indicator */}
            {hasAnyMedia && !isJobActive && (
              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-2">
                <span className="text-[11px] text-emerald-400 font-medium">✓ Static Graphics</span>
                <span className="text-[11px] text-emerald-400 font-medium">✓ Copy & Captions</span>
                {hasVideo ? (
                  <span className="text-[11px] text-emerald-400 font-medium">✓ Video Generation</span>
                ) : (
                  <span className="text-[11px] text-studio-500 font-medium">○ Videos — no video source</span>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleStartProcessing}
            disabled={!hasAnyMedia || isStartingProcess || isJobActive}
            className={`flex items-center space-x-2 px-6 py-3 rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-lg ${
              !hasAnyMedia || isJobActive
                ? 'bg-studio-800 text-studio-500 cursor-not-allowed border border-studio-700/50'
                : 'bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white shadow-brand-900/30 hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {isStartingProcess ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Queuing Job...</span>
              </>
            ) : isJobActive ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                <span>Running Pipeline ({activeJob?.progress}%)</span>
              </>
            ) : analyses.length > 0 ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Re-Analyze All Media</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-4 h-4" />
                <span>Start AI Analysis</span>
              </>
            )}
          </button>
        </div>

        {/* Upload Zone */}
        <section className="space-y-2">
          <h3 className="text-xs font-bold text-studio-300 uppercase tracking-wider flex items-center space-x-2">
            <Layers className="w-4 h-4 text-brand-400" />
            <span>Media Ingestion & Streaming</span>
          </h3>
          <MediaUploadZone
            productId={product.id}
            onUploadComplete={() => {
              onRefreshProduct();
              loadData();
            }}
          />
        </section>

        {/* Media Assets Gallery */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-studio-300 uppercase tracking-wider flex items-center space-x-2">
              <Film className="w-4 h-4 text-brand-400" />
              <span>Product Media ({mediaList.length})</span>
            </h3>

            {hasAnyMedia && (
              <span className="text-xs text-studio-400 font-medium">
                {imageCount > 0 && `${imageCount} Image${imageCount > 1 ? 's' : ''}`}
                {imageCount > 0 && videoCount > 0 && ' · '}
                {videoCount > 0 && `${videoCount} Video${videoCount > 1 ? 's' : ''}`}
              </span>
            )}
          </div>

          {mediaList.length === 0 ? (
            <div className="p-12 text-center bg-studio-900/40 border border-studio-800 rounded-xl space-y-2">
              <p className="text-sm font-medium text-studio-300">No media uploaded yet.</p>
              <p className="text-xs text-studio-500">
                Add images or videos above to begin AI analysis.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {mediaList.map((media) => (
                <MediaCard
                  key={media.id}
                  media={media}
                  onPreview={setSelectedMediaForPreview}
                  onDelete={handleDeleteMedia}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Lightbox / Preview Modal */}
      <MediaPreviewModal
        media={selectedMediaForPreview}
        onClose={() => setSelectedMediaForPreview(null)}
      />
    </div>
  );
};
