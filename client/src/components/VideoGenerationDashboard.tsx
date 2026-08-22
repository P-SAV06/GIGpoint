import React, { useState } from 'react';
import {
  VideoGeneration,
  CreativeStrategy,
  StrategyType,
  api,
  Product,
} from '../api/client';
import {
  Film,
  Sparkles,
  Crown,
  Tag,
  RefreshCw,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Sliders,
  Award,
  Video,
} from 'lucide-react';

interface VideoGenerationDashboardProps {
  product: Product;
  generatedVideos: VideoGeneration[];
  strategies: CreativeStrategy[];
  onRefresh: () => void;
}

export const VideoGenerationDashboard: React.FC<VideoGenerationDashboardProps> = ({
  product,
  generatedVideos,
  strategies,
  onRefresh,
}) => {
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [regeneratingType, setRegeneratingType] = useState<StrategyType | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [expandedStrategy, setExpandedStrategy] = useState<StrategyType | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);

  // Group latest videos by strategy type
  const showcaseVideo = generatedVideos.find((v) => v.strategyType === 'SHOWCASE');
  const luxuryVideo = generatedVideos.find((v) => v.strategyType === 'LUXURY');
  const offerVideo = generatedVideos.find((v) => v.strategyType === 'OFFER');

  const showcaseStrategy = strategies.find((s) => s.strategyType === 'SHOWCASE');
  const luxuryStrategy = strategies.find((s) => s.strategyType === 'LUXURY');
  const offerStrategy = strategies.find((s) => s.strategyType === 'OFFER');

  const handleGenerateAll = async () => {
    try {
      setIsGeneratingAll(true);
      setErrorMessage(null);
      await api.generateAllVideos(product.id);
      onRefresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate marketing videos');
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const handleRegenerateSingle = async (strategyType: StrategyType) => {
    try {
      setRegeneratingType(strategyType);
      setErrorMessage(null);
      await api.generateSingleStrategy(product.id, strategyType);
      onRefresh();
    } catch (err: any) {
      setErrorMessage(err.message || `Failed to regenerate ${strategyType} video`);
    } finally {
      setRegeneratingType(null);
    }
  };

  const hasAnyRendered = generatedVideos.length > 0;

  const renderStrategyCard = (
    strategyType: StrategyType,
    title: string,
    description: string,
    themeColor: 'brand' | 'amber' | 'emerald',
    Icon: any,
    video?: VideoGeneration,
    strategy?: CreativeStrategy
  ) => {
    const isRegenerating = regeneratingType === strategyType || isGeneratingAll;
    const isExpanded = expandedStrategy === strategyType;
    const streamUrl = video?.id ? `/api/generated-videos/${video.id}/stream` : '';
    const isCompleted = video?.status === 'COMPLETED';
    const isFailed = video?.status === 'FAILED';

    const colorClasses = {
      brand: {
        border: 'border-brand-500/40 hover:border-brand-500/80',
        badge: 'bg-brand-950 text-brand-300 border-brand-800/80',
        accent: 'text-brand-400',
        btn: 'bg-brand-600 hover:bg-brand-500 text-white',
        glow: 'shadow-brand-950/50',
      },
      amber: {
        border: 'border-amber-500/40 hover:border-amber-500/80',
        badge: 'bg-amber-950 text-amber-300 border-amber-800/80',
        accent: 'text-amber-400',
        btn: 'bg-amber-600 hover:bg-amber-500 text-white',
        glow: 'shadow-amber-950/50',
      },
      emerald: {
        border: 'border-emerald-500/40 hover:border-emerald-500/80',
        badge: 'bg-emerald-950 text-emerald-300 border-emerald-800/80',
        accent: 'text-emerald-400',
        btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
        glow: 'shadow-emerald-950/50',
      },
    }[themeColor];

    return (
      <div
        className={`bg-studio-900 border rounded-2xl overflow-hidden shadow-2xl transition-all flex flex-col justify-between ${colorClasses.border}`}
      >
        {/* Card Top Banner */}
        <div className="p-4 bg-studio-850 border-b border-studio-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className={`p-2 rounded-lg bg-studio-950 border border-studio-800 ${colorClasses.accent}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                  {title}
                </h4>
                {video && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold border ${colorClasses.badge}`}>
                    v{video.version}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-studio-400">{description}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-studio-950 text-studio-300 border border-studio-800">
              9:16 (1080×1920)
            </span>
          </div>
        </div>

        {/* Video Player & Rendering Canvas */}
        <div className="p-5 flex flex-col items-center justify-center bg-studio-950/60">
          {video && isCompleted ? (
            <div className="relative w-full max-w-[260px] aspect-[9/16] bg-black rounded-xl overflow-hidden shadow-2xl border border-studio-800 group">
              <video
                src={streamUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setPreviewVideoUrl(streamUrl)}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/90 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity border border-white/20"
                title="Expand Preview"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : isRegenerating ? (
            <div className="w-full max-w-[260px] aspect-[9/16] bg-studio-950 rounded-xl border border-dashed border-studio-700 flex flex-col items-center justify-center space-y-3 p-6 text-center">
              <Loader2 className={`w-8 h-8 animate-spin ${colorClasses.accent}`} />
              <div className="space-y-1">
                <span className="text-xs font-bold text-white uppercase tracking-wider block">
                  Rendering 9:16 Video
                </span>
                <span className="text-[10px] text-studio-400 block font-mono">
                  Cropping • Overlays • FFmpeg Encoding
                </span>
              </div>
            </div>
          ) : isFailed ? (
            <div className="w-full max-w-[260px] aspect-[9/16] bg-red-950/20 rounded-xl border border-red-800/60 flex flex-col items-center justify-center space-y-2 p-6 text-center">
              <AlertCircle className="w-8 h-8 text-red-400" />
              <span className="text-xs font-bold text-red-300">Rendering Failed</span>
              <span className="text-[10px] text-studio-400">{video?.errorMessage || 'Check logs'}</span>
            </div>
          ) : (
            <div className="w-full max-w-[260px] aspect-[9/16] bg-studio-950/40 rounded-xl border border-dashed border-studio-800 flex flex-col items-center justify-center space-y-2 p-6 text-center">
              <Video className="w-8 h-8 text-studio-600" />
              <span className="text-xs font-semibold text-studio-400">Ready to Render</span>
              <span className="text-[10px] text-studio-500">
                Click Generate below to produce 9:16 vertical video.
              </span>
            </div>
          )}
        </div>

        {/* Card Footer & Action Controls */}
        <div className="p-4 bg-studio-900 border-t border-studio-800/80 space-y-3">
          {/* Metadata Badges */}
          {video && isCompleted && (
            <div className="flex items-center justify-between text-[11px] font-mono text-studio-400 bg-studio-950 px-3 py-2 rounded-lg border border-studio-800">
              <span className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-studio-500" />
                <span>{video.durationSeconds || 15}s</span>
              </span>
              <span>1080×1920</span>
              <span className="text-emerald-400 font-semibold flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>H.264 / AAC</span>
              </span>
            </div>
          )}

          {/* Collapsible Strategy Sequence Details */}
          {strategy && (
            <div className="space-y-1.5">
              <button
                onClick={() => setExpandedStrategy(isExpanded ? null : strategyType)}
                className="w-full flex items-center justify-between text-[11px] font-medium text-studio-400 hover:text-studio-200 py-1 transition-colors"
              >
                <span className="flex items-center space-x-1.5">
                  <Sliders className="w-3 h-3" />
                  <span>Strategy & Clip Sequence ({strategy.clipSelections.length} clips)</span>
                </span>
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {isExpanded && (
                <div className="p-2.5 rounded-lg bg-studio-950 border border-studio-800/80 space-y-2 text-[10px] text-studio-300">
                  <div className="space-y-1">
                    {strategy.clipSelections.map((sel) => (
                      <div key={sel.order} className="flex items-start justify-between border-b border-studio-800/40 pb-1">
                        <span className="font-mono text-studio-400">#{sel.order} [{sel.shotType}]</span>
                        <span className="text-studio-200 truncate max-w-[150px]" title={sel.selectionReason}>
                          {sel.selectionReason}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 text-[9px] text-studio-500 font-mono">
                    Overlays: {strategy.textOverlays.map((o) => o.text).join(' • ')}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Button: Individual Regenerate */}
          <button
            onClick={() => handleRegenerateSingle(strategyType)}
            disabled={isRegenerating}
            className={`w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all shadow-md ${
              isRegenerating
                ? 'bg-studio-800 text-studio-500 cursor-not-allowed'
                : `${colorClasses.btn} active:scale-[0.98]`
            }`}
          >
            {isRegenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Rendering...</span>
              </>
            ) : isCompleted ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate {title}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Generate {title}</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  const hasVideoMedia = (product.media || []).some((m) => m.type === 'VIDEO');

  return (
    <div className="space-y-6">
      {/* Top Header & Batch Generation Trigger */}
      <div className="bg-studio-900 border border-studio-800 rounded-xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <Film className="w-5 h-5 text-brand-400" />
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Creative Strategy & 9:16 Video Generation
              </h3>
            </div>
            <p className="text-xs text-studio-400 mt-1">
              {hasVideoMedia
                ? 'Renders 3 distinct vertical marketing videos (1080×1920) with product-aware cropping, verified typography, price tags, and offer badges.'
                : 'Video generation unavailable — no video source provided. Upload at least one video to enable this feature.'}
            </p>
          </div>

          {/* Master Batch Generation Trigger */}
          <button
            onClick={handleGenerateAll}
            disabled={isGeneratingAll || !hasVideoMedia}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-xl transition-all ${
              isGeneratingAll || !hasVideoMedia
                ? 'bg-studio-800 text-studio-500 cursor-not-allowed border border-studio-700/50'
                : 'bg-gradient-to-r from-brand-600 via-purple-600 to-pink-600 hover:from-brand-500 hover:to-pink-500 text-white shadow-brand-950/60 hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {!hasVideoMedia ? (
              <>
                <Film className="w-4 h-4" />
                <span>No Video Source</span>
              </>
            ) : isGeneratingAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rendering All 3 Videos...</span>
              </>
            ) : hasAnyRendered ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Regenerate All 3 Videos</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate All 3 Marketing Videos</span>
              </>
            )}
          </button>
        </div>

        {/* Error notification banner */}
        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-950/80 border border-red-800 text-red-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* 3 Strategy Videos Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {renderStrategyCard(
          'SHOWCASE',
          'Showcase Video',
          'Clean hero product presentation & high visibility',
          'brand',
          Sparkles,
          showcaseVideo,
          showcaseStrategy
        )}

        {renderStrategyCard(
          'LUXURY',
          'Luxury Video',
          'Atmospheric, premium texture & subtle minimal text',
          'amber',
          Crown,
          luxuryVideo,
          luxuryStrategy
        )}

        {renderStrategyCard(
          'OFFER',
          'Offer Video',
          `Special promotion with verified ${product.offer || 'Offer'} & price`,
          'emerald',
          Tag,
          offerVideo,
          offerStrategy
        )}
      </div>

      {/* Fullscreen Video Preview Lightbox Modal */}
      {previewVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="relative max-w-sm w-full aspect-[9/16] bg-black rounded-2xl overflow-hidden shadow-2xl border border-studio-700 flex flex-col">
            <button
              onClick={() => setPreviewVideoUrl(null)}
              className="absolute top-4 right-4 z-10 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black text-white text-xs font-bold border border-white/20"
            >
              ✕ Close
            </button>
            <video
              src={previewVideoUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
};
