import React, { useState, useEffect } from 'react';
import {
  Product,
  VideoGeneration,
  CreativeStrategy,
  MarketingContentData,
  GeneratedMarketingAsset,
  MarketingCopy,
  api,
} from '../api/client';
import {
  Clapperboard,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Film,
  Image as ImageIcon,
  Award,
  ArrowRight,
  Maximize2,
  Volume2,
  VolumeX,
  Info,
} from 'lucide-react';
import { AppView } from './Sidebar';

export type DeliverableType =
  | 'SHOWCASE_VIDEO'
  | 'LUXURY_VIDEO'
  | 'OFFER_VIDEO'
  | 'PRODUCT_POST'
  | 'OFFER_BANNER'
  | 'CAROUSEL_SLIDE_1'
  | 'CAROUSEL_SLIDE_2'
  | 'CAROUSEL_SLIDE_3';

interface CreativeStudioViewProps {
  product: Product;
  onRefreshProduct: () => void;
  onNavigate: (view: AppView) => void;
}

export const CreativeStudioView: React.FC<CreativeStudioViewProps> = ({
  product,
  onRefreshProduct,
  onNavigate,
}) => {
  const mediaList = product.media || [];
  const videoMedia = mediaList.filter((m) => m.type === 'VIDEO');
  const imageMedia = mediaList.filter((m) => m.type === 'IMAGE');
  const hasVideos = videoMedia.length > 0;
  const hasImages = imageMedia.length > 0;

  // Default to static deliverable if image-only, else showcase video
  const [selectedDeliverable, setSelectedDeliverable] = useState<DeliverableType>(
    hasVideos ? 'SHOWCASE_VIDEO' : 'PRODUCT_POST'
  );
  const [generatedVideos, setGeneratedVideos] = useState<VideoGeneration[]>([]);
  const [strategies, setStrategies] = useState<CreativeStrategy[]>([]);
  const [marketingContent, setMarketingContent] = useState<MarketingContentData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Video playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const loadData = async () => {
    try {
      setLoadingData(true);
      if (hasVideos) {
        const videoData = await api.getGeneratedVideos(product.id);
        setGeneratedVideos(videoData.latestVideos);
        setStrategies(videoData.strategies);
      }

      const mData = await api.getMarketingContent(product.id);
      setMarketingContent(mData.data);
    } catch (err) {
      console.error('Failed to load studio data:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [product.id, hasVideos]);

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Find active deliverable objects
  const showcaseVideo = generatedVideos.find((v) => (v.strategyType || (v as any).strategy_type) === 'SHOWCASE');
  const luxuryVideo = generatedVideos.find((v) => (v.strategyType || (v as any).strategy_type) === 'LUXURY');
  const offerVideo = generatedVideos.find((v) => (v.strategyType || (v as any).strategy_type) === 'OFFER');

  const productPost = marketingContent?.productPost;
  const offerBanner = marketingContent?.offerBanner;
  const carouselSlides = marketingContent?.carouselSlides || [];
  const slide1 = carouselSlides.find((s) => s.carouselSlideNumber === 1);
  const slide2 = carouselSlides.find((s) => s.carouselSlideNumber === 2);
  const slide3 = carouselSlides.find((s) => s.carouselSlideNumber === 3);
  const copy = marketingContent?.copy;

  // Active deliverable media path
  let currentVideoObj: VideoGeneration | undefined;
  let currentImageObj: GeneratedMarketingAsset | undefined;
  let canvasAspect = 'aspect-[9/16] max-w-[340px]';
  const isVideoDeliverable = selectedDeliverable.includes('VIDEO');

  if (selectedDeliverable === 'SHOWCASE_VIDEO') {
    currentVideoObj = showcaseVideo;
    canvasAspect = 'aspect-[9/16] max-w-[340px]';
  } else if (selectedDeliverable === 'LUXURY_VIDEO') {
    currentVideoObj = luxuryVideo;
    canvasAspect = 'aspect-[9/16] max-w-[340px]';
  } else if (selectedDeliverable === 'OFFER_VIDEO') {
    currentVideoObj = offerVideo;
    canvasAspect = 'aspect-[9/16] max-w-[340px]';
  } else if (selectedDeliverable === 'PRODUCT_POST') {
    currentImageObj = productPost;
    canvasAspect = 'aspect-square max-w-[440px]';
  } else if (selectedDeliverable === 'OFFER_BANNER') {
    currentImageObj = offerBanner;
    canvasAspect = 'aspect-[9/16] max-w-[340px]';
  } else if (selectedDeliverable === 'CAROUSEL_SLIDE_1') {
    currentImageObj = slide1;
    canvasAspect = 'aspect-square max-w-[440px]';
  } else if (selectedDeliverable === 'CAROUSEL_SLIDE_2') {
    currentImageObj = slide2;
    canvasAspect = 'aspect-square max-w-[440px]';
  } else if (selectedDeliverable === 'CAROUSEL_SLIDE_3') {
    currentImageObj = slide3;
    canvasAspect = 'aspect-square max-w-[440px]';
  }

  const handleGenerateAll = async () => {
    if (!hasVideos && !hasImages) {
      setActionMessage({ type: 'error', text: 'Add at least one image or video to continue.' });
      return;
    }

    try {
      setIsGenerating(true);
      setActionMessage(null);

      if (hasVideos) {
        await api.generateAllVideos(product.id);
      }
      await api.generateAllMarketingContent(product.id);

      setActionMessage({
        type: 'success',
        text: hasVideos
          ? 'Rendered 3 videos + 5 static marketing graphics!'
          : 'Rendered static marketing graphics & copy (Image-Only mode)!',
      });
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Generation failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSingleRegenerate = async () => {
    if (isVideoDeliverable && !hasVideos) {
      setActionMessage({
        type: 'error',
        text: 'Video generation is unavailable because no video media was provided.',
      });
      return;
    }

    try {
      setIsGenerating(true);
      setActionMessage(null);
      if (selectedDeliverable === 'SHOWCASE_VIDEO') {
        await api.generateSingleStrategy(product.id, 'SHOWCASE');
      } else if (selectedDeliverable === 'LUXURY_VIDEO') {
        await api.generateSingleStrategy(product.id, 'LUXURY');
      } else if (selectedDeliverable === 'OFFER_VIDEO') {
        await api.generateSingleStrategy(product.id, 'OFFER');
      } else if (selectedDeliverable === 'PRODUCT_POST') {
        await api.generateSingleAsset(product.id, 'PRODUCT_POST');
      } else if (selectedDeliverable === 'OFFER_BANNER') {
        await api.generateSingleAsset(product.id, 'OFFER_BANNER');
      } else if (selectedDeliverable.startsWith('CAROUSEL_SLIDE')) {
        await api.generateSingleAsset(product.id, 'CAROUSEL_SLIDE');
      }
      setActionMessage({
        type: 'success',
        text: `Regenerated ${selectedDeliverable.replace(/_/g, ' ')} successfully!`,
      });
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Regeneration failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF9F6] overflow-hidden">
      {/* Studio Top Control Strip */}
      <div className="h-14 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between z-10 flex-shrink-0">
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 rounded-lg bg-[#172033] text-white flex items-center justify-center shadow-sm">
            <Clapperboard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#172033] leading-none">
              Creative Studio Workspace
            </h2>
            <div className="flex items-center space-x-2 text-[11px] text-[#64748B] mt-0.5">
              <span>{imageMedia.length} Photos</span>
              <span>•</span>
              <span>{videoMedia.length} Videos</span>
              <span>•</span>
              <span className="font-semibold text-[#2563EB]">
                {hasVideos && hasImages
                  ? 'Full Video + Static Pipeline'
                  : hasVideos
                  ? 'Video Pipeline + Frame Extraction'
                  : hasImages
                  ? 'Static Creative Pipeline'
                  : 'No Media Uploaded'}
              </span>
            </div>
          </div>
        </div>

        {/* Global Pipeline Action Buttons */}
        <div className="flex items-center space-x-3">
          {actionMessage && (
            <div
              className={`badge-pill text-xs py-1 px-3 ${
                actionMessage.type === 'success' ? 'badge-success' : 'badge-error'
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <button
            onClick={handleSingleRegenerate}
            disabled={isGenerating || (isVideoDeliverable && !hasVideos)}
            className="btn-secondary text-xs py-1.5 px-3 flex items-center space-x-1.5 shadow-sm"
            title="Regenerate only this selected asset"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate Selected</span>
          </button>

          <button
            onClick={handleGenerateAll}
            disabled={isGenerating || (!hasVideos && !hasImages)}
            className="btn-primary text-xs py-1.5 px-4 flex items-center space-x-2 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isGenerating
                ? 'Rendering Engine Active...'
                : hasVideos
                ? 'Render Full Marketing Suite'
                : 'Render Static Marketing Suite'}
            </span>
          </button>
        </div>
      </div>

      {/* Primary 3-Column Studio Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* ================= COLUMN 1: LEFT TOOL & ASSET SELECTOR ================= */}
        <div className="w-72 bg-white border-r border-[#E2E8F0] p-4 flex flex-col justify-between overflow-y-auto flex-shrink-0">
          <div className="space-y-6">
            {/* 9:16 Vertical Video Formats */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#172033] flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#2563EB]" /> 9:16 Video Creatives
                </span>
                <span className="text-[10px] font-bold text-[#64748B]">1080×1920</span>
              </div>

              {!hasVideos && (
                <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] text-[11px] text-[#64748B] flex items-start space-x-2">
                  <Info className="w-3.5 h-3.5 text-[#94A3B8] flex-shrink-0 mt-0.5" />
                  <span>Videos unavailable — no video media was provided.</span>
                </div>
              )}

              <div className="space-y-1.5">
                {[
                  { id: 'SHOWCASE_VIDEO', label: 'Showcase Video', badge: 'Attribute Focus', exists: !!showcaseVideo },
                  { id: 'LUXURY_VIDEO', label: 'Luxury Video', badge: 'Gold Typography', exists: !!luxuryVideo },
                  { id: 'OFFER_VIDEO', label: 'Offer Video', badge: 'Conversion Hook', exists: !!offerVideo },
                ].map((item) => {
                  const isSelected = selectedDeliverable === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedDeliverable(item.id as DeliverableType)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#EBF3FC] border-[#2563EB] text-[#172033] shadow-sm'
                          : !hasVideos
                          ? 'bg-[#FAF9F6]/50 border-[#E2E8F0] text-[#94A3B8] hover:border-[#CBD5E1]'
                          : 'bg-[#FAF9F6] border-[#E2E8F0] text-[#475569] hover:border-[#C7DBF7]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold">{item.label}</div>
                        <div className="text-[10px] text-[#64748B]">
                          {!hasVideos ? 'No Video Media' : item.badge}
                        </div>
                      </div>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          !hasVideos
                            ? 'bg-[#CBD5E1]'
                            : item.exists
                            ? 'bg-[#16A34A]'
                            : 'bg-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Static Graphics Formats */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#172033] flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED]" /> Static Deliverables
                </span>
                <span className="text-[10px] font-bold text-[#64748B]">High-Res</span>
              </div>

              <div className="space-y-1.5">
                {[
                  { id: 'PRODUCT_POST', label: 'Product Post', sub: '1:1 Feed Post', exists: !!productPost },
                  { id: 'OFFER_BANNER', label: 'Offer Banner', sub: '9:16 Story Banner', exists: !!offerBanner },
                  { id: 'CAROUSEL_SLIDE_1', label: 'Carousel: Slide 1', sub: 'Hero Cover', exists: !!slide1 },
                  { id: 'CAROUSEL_SLIDE_2', label: 'Carousel: Slide 2', sub: 'Craft & Weave', exists: !!slide2 },
                  { id: 'CAROUSEL_SLIDE_3', label: 'Carousel: Slide 3', sub: 'Styling & Offer', exists: !!slide3 },
                ].map((item) => {
                  const isSelected = selectedDeliverable === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedDeliverable(item.id as DeliverableType)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-[#F5F3FF] border-[#7C3AED] text-[#172033] shadow-sm'
                          : 'bg-[#FAF9F6] border-[#E2E8F0] text-[#475569] hover:border-[#DDD6FE]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold">{item.label}</div>
                        <div className="text-[10px] text-[#64748B]">
                          {item.sub} {!hasImages && hasVideos ? '(from video)' : ''}
                        </div>
                      </div>
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.exists ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Left Panel Footer: QA Shortcut */}
          <div className="pt-4 border-t border-[#E2E8F0]">
            <button
              onClick={() => onNavigate('qa')}
              className="w-full btn-secondary text-xs py-2 flex items-center justify-center space-x-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>Inspect in QA Dashboard</span>
            </button>
          </div>
        </div>

        {/* ================= COLUMN 2: CENTER LARGE CANVAS ================= */}
        <div className="flex-1 bg-[#F1F5F9] p-6 flex flex-col items-center justify-center overflow-y-auto relative select-none">
          {/* Canvas Wrapper */}
          <div className={`w-full ${canvasAspect} bg-black rounded-2xl overflow-hidden shadow-2xl border-4 border-white relative group flex items-center justify-center`}>
            {/* Case A: Video Deliverable on Image-Only Product */}
            {isVideoDeliverable && !hasVideos ? (
              <div className="p-8 text-center text-white space-y-3">
                <Film className="w-12 h-12 mx-auto text-white/30" />
                <p className="text-xs font-bold text-white/90">Video Generation Unavailable</p>
                <p className="text-[11px] text-white/60 max-w-[220px] mx-auto leading-relaxed">
                  No video media was provided for this product. Static marketing assets (Product Post, Offer Banner, 3-Slide Carousel) and copy are fully available.
                </p>
                <button
                  onClick={() => setSelectedDeliverable('PRODUCT_POST')}
                  className="btn-primary text-xs py-1.5 px-3 bg-white text-[#172033] hover:bg-slate-100 mx-auto"
                >
                  View Product Post
                </button>
              </div>
            ) : currentVideoObj ? (
              /* Case B: Rendered Video */
              <div className="w-full h-full relative flex items-center justify-center">
                <video
                  ref={videoRef}
                  src={`/api/generated-videos/${currentVideoObj.id}/stream`}
                  controls={false}
                  loop
                  muted={isMuted}
                  className="w-full h-full object-cover"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                />

                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold border border-white/20">
                      {currentVideoObj.strategyType || (currentVideoObj as any).strategy_type} 9:16 (v{currentVideoObj.version})
                    </span>
                    <button
                      onClick={() => setIsMuted(!isMuted)}
                      className="p-1.5 rounded-lg bg-black/60 backdrop-blur-md text-white hover:bg-black/80"
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-center">
                    <button
                      onClick={togglePlay}
                      className="w-12 h-12 rounded-full bg-white text-[#172033] flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                  </div>

                  <div className="text-[11px] text-white/80 font-mono text-center">
                    {currentVideoObj.width}×{currentVideoObj.height} • Smart Cropped
                  </div>
                </div>
              </div>
            ) : currentImageObj ? (
              /* Case C: Rendered Static Graphic */
              <div className="w-full h-full relative">
                <img
                  src={`/api/generated-assets/${currentImageObj.id}/stream`}
                  alt={selectedDeliverable}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold border border-white/20">
                  {currentImageObj.assetType} ({currentImageObj.width}×{currentImageObj.height})
                </div>
              </div>
            ) : (
              /* Case D: Not Rendered Yet */
              <div className="p-8 text-center text-white space-y-3">
                <Clapperboard className="w-12 h-12 mx-auto text-white/40" />
                <p className="text-xs font-bold text-white/90">Asset Not Rendered Yet</p>
                <p className="text-[11px] text-white/60 max-w-[200px] mx-auto">
                  Click 'Render Marketing Suite' to generate this deliverable.
                </p>
                <button
                  onClick={handleSingleRegenerate}
                  disabled={isGenerating}
                  className="btn-primary text-xs py-1.5 px-3 bg-white text-[#172033] hover:bg-slate-100"
                >
                  Render Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ================= COLUMN 3: RIGHT PROPERTIES & COPY PANEL ================= */}
        <div className="w-80 bg-white border-l border-[#E2E8F0] p-5 flex flex-col justify-between overflow-y-auto flex-shrink-0 space-y-6">
          <div className="space-y-6">
            {/* Catalog Grounding Facts */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#172033]">
                  Authoritative Facts
                </span>
                <span className="badge-pill badge-success text-[10px] py-0.5 px-2">
                  Database Grounded
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Product:</span>
                  <span className="font-bold text-[#172033] text-right line-clamp-1 max-w-[140px]">
                    {product.productName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Verified Price:</span>
                  <span className="font-extrabold text-[#172033]">
                    ₹{Number(product.price).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Active Offer:</span>
                  <span className="font-bold text-[#2563EB]">
                    {product.offer || 'Standard Pricing'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Category:</span>
                  <span className="font-semibold text-[#172033]">{product.category}</span>
                </div>
              </div>
            </div>

            {/* Generated Marketing Copy */}
            {copy ? (
              <div className="space-y-4">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#172033]">
                  Marketing Copy Studio
                </span>

                {/* Primary Caption */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#475569]">Primary Caption</span>
                    <button
                      onClick={() => handleCopyText(copy.primaryCaption, 'primary')}
                      className="text-[10px] font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      {copiedKey === 'primary' ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'primary' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#E2E8F0] text-xs text-[#172033] max-h-24 overflow-y-auto leading-relaxed">
                    {copy.primaryCaption}
                  </div>
                </div>

                {/* Short Hook */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#475569]">Short Hook</span>
                    <button
                      onClick={() => handleCopyText(copy.shortCaption, 'short')}
                      className="text-[10px] font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      {copiedKey === 'short' ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'short' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#E2E8F0] text-xs font-semibold text-[#172033]">
                    {copy.shortCaption}
                  </div>
                </div>

                {/* Call-to-Action */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#475569]">CTA</span>
                    <button
                      onClick={() => handleCopyText(copy.cta, 'cta')}
                      className="text-[10px] font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      {copiedKey === 'cta' ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'cta' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2 rounded-lg bg-[#EBF3FC] border border-[#C7DBF7] text-xs font-bold text-[#2563EB]">
                    {copy.cta}
                  </div>
                </div>

                {/* Hashtags */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#475569]">Hashtags</span>
                    <button
                      onClick={() => handleCopyText(copy.hashtags.join(' '), 'tags')}
                      className="text-[10px] font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      {copiedKey === 'tags' ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'tags' ? 'Copied' : 'Copy All'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {copy.hashtags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#64748B] text-[10px] font-medium font-mono">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] text-center text-xs text-[#64748B]">
                Copy not generated yet.
              </div>
            )}
          </div>

          {/* Bottom Human Review Action */}
          <div className="pt-4 border-t border-[#E2E8F0] space-y-2">
            <button
              onClick={() => onNavigate('qa')}
              className="w-full btn-primary text-xs py-2.5 flex items-center justify-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Review & Approve In QA</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
