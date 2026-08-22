import React, { useState } from 'react';
import {
  Product,
  GeneratedMarketingAsset,
  MarketingCopy,
  MarketingContentData,
  MarketingAssetType,
  api,
} from '../api/client';
import {
  Sparkles,
  Image as ImageIcon,
  Layers,
  Tag,
  Copy,
  Check,
  RefreshCw,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Hash,
  ShoppingBag,
  Loader2,
  AlertCircle,
} from 'lucide-react';

interface MarketingContentDashboardProps {
  product: Product;
  contentData: MarketingContentData | null;
  onRefresh: () => void;
}

export const MarketingContentDashboard: React.FC<MarketingContentDashboardProps> = ({
  product,
  contentData,
  onRefresh,
}) => {
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [regeneratingType, setRegeneratingType] = useState<string | null>(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [previewAssetUrl, setPreviewAssetUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const productPost = contentData?.productPost;
  const offerBanner = contentData?.offerBanner;
  const carouselSlides = contentData?.carouselSlides || [];
  const copy = contentData?.copy;

  const handleCopyText = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleGenerateAll = async () => {
    try {
      setIsGeneratingAll(true);
      setErrorMessage(null);
      await api.generateAllMarketingContent(product.id);
      onRefresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate static marketing content');
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const handleRegenerateAsset = async (type: MarketingAssetType) => {
    try {
      setRegeneratingType(type);
      setErrorMessage(null);
      await api.generateSingleAsset(product.id, type);
      onRefresh();
    } catch (err: any) {
      setErrorMessage(err.message || `Failed to regenerate ${type}`);
    } finally {
      setRegeneratingType(null);
    }
  };

  const handleRegenerateCopy = async () => {
    try {
      setRegeneratingType('COPY');
      setErrorMessage(null);
      await api.generateCopy(product.id);
      onRefresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to regenerate copy');
    } finally {
      setRegeneratingType(null);
    }
  };

  const activeCarouselSlide = carouselSlides[currentSlideIndex];

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-studio-900 border border-studio-800 rounded-xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <ImageIcon className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Static Creatives & Marketing Copy Engine
              </h3>
            </div>
            <p className="text-xs text-studio-400 mt-1">
              Deterministically generates branded Product Posts, Offer Banners, 3-Slide Carousels, and verified marketing copy.
            </p>
          </div>

          <button
            onClick={handleGenerateAll}
            disabled={isGeneratingAll}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-xl transition-all ${
              isGeneratingAll
                ? 'bg-studio-800 text-studio-500 cursor-not-allowed border border-studio-700/50'
                : 'bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white shadow-amber-950/60 hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {isGeneratingAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Composing Creatives & Copy...</span>
              </>
            ) : contentData?.allAssets && contentData.allAssets.length > 0 ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Regenerate All Creatives & Copy</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate All Marketing Creatives</span>
              </>
            )}
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-lg bg-red-950/80 border border-red-800 text-red-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Visual Creatives 3-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 1. Product Post Card */}
        <div className="bg-studio-900 border border-brand-500/30 hover:border-brand-500/70 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between transition-all">
          <div className="p-4 bg-studio-850 border-b border-studio-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingBag className="w-4 h-4 text-brand-400" />
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Branded Product Post
              </h4>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-studio-950 text-studio-300 border border-studio-800">
              1:1 (1080×1080)
            </span>
          </div>

          <div className="p-5 flex flex-col items-center justify-center bg-studio-950/60">
            {productPost ? (
              <div className="relative w-full max-w-[280px] aspect-square rounded-xl overflow-hidden shadow-2xl border border-studio-800 group">
                <img
                  src={`/api/generated-assets/${productPost.id}/stream`}
                  alt="Branded Product Post"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setPreviewAssetUrl(`/api/generated-assets/${productPost.id}/stream`)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/90 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity border border-white/20"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full max-w-[280px] aspect-square bg-studio-950/40 rounded-xl border border-dashed border-studio-800 flex flex-col items-center justify-center space-y-2 p-6 text-center">
                <ImageIcon className="w-8 h-8 text-studio-600" />
                <span className="text-xs font-semibold text-studio-400">Ready to Generate</span>
                <span className="text-[10px] text-studio-500">
                  Click Generate to render branded square product creative.
                </span>
              </div>
            )}
          </div>

          <div className="p-4 bg-studio-900 border-t border-studio-800">
            <button
              onClick={() => handleRegenerateAsset('PRODUCT_POST')}
              disabled={regeneratingType === 'PRODUCT_POST' || isGeneratingAll}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 bg-brand-600 hover:bg-brand-500 text-white transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
            >
              {regeneratingType === 'PRODUCT_POST' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{productPost ? 'Regenerate Post' : 'Generate Post'}</span>
            </button>
          </div>
        </div>

        {/* 2. Offer Banner Card */}
        <div className="bg-studio-900 border border-emerald-500/30 hover:border-emerald-500/70 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between transition-all">
          <div className="p-4 bg-studio-850 border-b border-studio-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Tag className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Offer Banner
              </h4>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-studio-950 text-emerald-300 border border-emerald-800/60">
              {product.offer || 'PROMO'}
            </span>
          </div>

          <div className="p-5 flex flex-col items-center justify-center bg-studio-950/60">
            {offerBanner ? (
              <div className="relative w-full max-w-[280px] aspect-square rounded-xl overflow-hidden shadow-2xl border border-studio-800 group">
                <img
                  src={`/api/generated-assets/${offerBanner.id}/stream`}
                  alt="Offer Banner"
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setPreviewAssetUrl(`/api/generated-assets/${offerBanner.id}/stream`)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/90 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity border border-white/20"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full max-w-[280px] aspect-square bg-studio-950/40 rounded-xl border border-dashed border-studio-800 flex flex-col items-center justify-center space-y-2 p-6 text-center">
                <Tag className="w-8 h-8 text-studio-600" />
                <span className="text-xs font-semibold text-studio-400">Ready to Generate</span>
                <span className="text-[10px] text-studio-500">
                  Produces verified {product.offer || 'offer'} & ₹{product.price.toLocaleString()} banner.
                </span>
              </div>
            )}
          </div>

          <div className="p-4 bg-studio-900 border-t border-studio-800">
            <button
              onClick={() => handleRegenerateAsset('OFFER_BANNER')}
              disabled={regeneratingType === 'OFFER_BANNER' || isGeneratingAll}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
            >
              {regeneratingType === 'OFFER_BANNER' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{offerBanner ? 'Regenerate Banner' : 'Generate Banner'}</span>
            </button>
          </div>
        </div>

        {/* 3. 3-Slide Carousel Card */}
        <div className="bg-studio-900 border border-amber-500/30 hover:border-amber-500/70 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between transition-all">
          <div className="p-4 bg-studio-850 border-b border-studio-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">
                3-Slide Carousel
              </h4>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold bg-studio-950 text-amber-300 border border-amber-800/60">
              Slide {currentSlideIndex + 1} of {carouselSlides.length || 3}
            </span>
          </div>

          <div className="p-5 flex flex-col items-center justify-center bg-studio-950/60 space-y-3">
            {activeCarouselSlide ? (
              <div className="relative w-full max-w-[280px] aspect-square rounded-xl overflow-hidden shadow-2xl border border-studio-800 group">
                <img
                  src={`/api/generated-assets/${activeCarouselSlide.id}/stream`}
                  alt={`Carousel Slide ${currentSlideIndex + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => setPreviewAssetUrl(`/api/generated-assets/${activeCarouselSlide.id}/stream`)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/90 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity border border-white/20"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="w-full max-w-[280px] aspect-square bg-studio-950/40 rounded-xl border border-dashed border-studio-800 flex flex-col items-center justify-center space-y-2 p-6 text-center">
                <Layers className="w-8 h-8 text-studio-600" />
                <span className="text-xs font-semibold text-studio-400">Ready to Generate</span>
                <span className="text-[10px] text-studio-500">
                  Composes 3 storytelling slides (Hero, Texture, Offer + CTA).
                </span>
              </div>
            )}

            {/* Carousel Slide Navigator */}
            {carouselSlides.length > 0 && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentSlideIndex((prev) => (prev > 0 ? prev - 1 : carouselSlides.length - 1))}
                  className="p-1 rounded-lg bg-studio-850 hover:bg-studio-800 text-white border border-studio-700"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                {carouselSlides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlideIndex(idx)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold font-mono transition-colors border ${
                      currentSlideIndex === idx
                        ? 'bg-amber-600 text-white border-amber-500'
                        : 'bg-studio-850 text-studio-400 border-studio-700 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentSlideIndex((prev) => (prev < carouselSlides.length - 1 ? prev + 1 : 0))}
                  className="p-1 rounded-lg bg-studio-850 hover:bg-studio-800 text-white border border-studio-700"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="p-4 bg-studio-900 border-t border-studio-800">
            <button
              onClick={() => handleRegenerateAsset('CAROUSEL_SLIDE')}
              disabled={regeneratingType === 'CAROUSEL_SLIDE' || isGeneratingAll}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
            >
              {regeneratingType === 'CAROUSEL_SLIDE' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{carouselSlides.length > 0 ? 'Regenerate Carousel (3 Slides)' : 'Generate Carousel'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Marketing Copy & Captions Section */}
      <div className="bg-studio-900 border border-studio-800 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-studio-800 pb-4">
          <div className="flex items-center space-x-2.5">
            <FileText className="w-5 h-5 text-brand-400" />
            <div>
              <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">
                Grounded Marketing Copy & Social Kit
              </h4>
              <p className="text-xs text-studio-400">
                100% grounded in verified product data from Supabase. Zero hallucinated claims.
              </p>
            </div>
          </div>

          <button
            onClick={handleRegenerateCopy}
            disabled={regeneratingType === 'COPY' || isGeneratingAll}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-studio-800 hover:bg-studio-700 text-studio-200 border border-studio-700 transition-colors"
          >
            {regeneratingType === 'COPY' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Regenerate Copy</span>
          </button>
        </div>

        {copy ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Primary Caption */}
            <div className="bg-studio-950 p-4 rounded-xl border border-studio-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-studio-300 uppercase tracking-wider">
                  Primary Caption
                </span>
                <button
                  onClick={() => handleCopyText(copy.primaryCaption, 'primary')}
                  className="flex items-center space-x-1 text-xs text-brand-400 hover:text-brand-300"
                >
                  {copiedField === 'primary' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedField === 'primary' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-studio-300 whitespace-pre-line leading-relaxed font-mono bg-studio-900/60 p-3 rounded-lg border border-studio-800/80">
                {copy.primaryCaption}
              </p>
            </div>

            <div className="space-y-4">
              {/* Short Caption */}
              <div className="bg-studio-950 p-4 rounded-xl border border-studio-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-studio-300 uppercase tracking-wider">
                    Short Hook Caption
                  </span>
                  <button
                    onClick={() => handleCopyText(copy.shortCaption, 'short')}
                    className="flex items-center space-x-1 text-xs text-brand-400 hover:text-brand-300"
                  >
                    {copiedField === 'short' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'short' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-xs text-studio-200 font-mono bg-studio-900/60 p-2.5 rounded-lg border border-studio-800/80">
                  {copy.shortCaption}
                </p>
              </div>

              {/* Call To Action */}
              <div className="bg-studio-950 p-4 rounded-xl border border-studio-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-studio-300 uppercase tracking-wider">
                    Call To Action (CTA)
                  </span>
                  <button
                    onClick={() => handleCopyText(copy.cta, 'cta')}
                    className="flex items-center space-x-1 text-xs text-brand-400 hover:text-brand-300"
                  >
                    {copiedField === 'cta' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'cta' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="text-xs text-amber-300 font-semibold font-mono bg-studio-900/60 p-2.5 rounded-lg border border-studio-800/80">
                  {copy.cta}
                </p>
              </div>

              {/* Hashtags */}
              <div className="bg-studio-950 p-4 rounded-xl border border-studio-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-studio-300 uppercase tracking-wider flex items-center space-x-1">
                    <Hash className="w-3.5 h-3.5 text-studio-400" />
                    <span>Hashtags ({copy.hashtags.length})</span>
                  </span>
                  <button
                    onClick={() => handleCopyText(copy.hashtags.join(' '), 'hashtags')}
                    className="flex items-center space-x-1 text-xs text-brand-400 hover:text-brand-300"
                  >
                    {copiedField === 'hashtags' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedField === 'hashtags' ? 'Copied All' : 'Copy All'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {copy.hashtags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-studio-900 text-brand-300 border border-studio-800 hover:border-brand-600 transition-colors cursor-pointer"
                      onClick={() => handleCopyText(tag, `tag-${idx}`)}
                      title="Click to copy single tag"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-studio-950 rounded-xl border border-studio-800 text-studio-500 text-xs">
            No marketing copy generated yet. Click "Generate All Marketing Creatives" above.
          </div>
        )}
      </div>

      {/* Fullscreen Image Preview Lightbox */}
      {previewAssetUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="relative max-w-2xl w-full aspect-square bg-black rounded-2xl overflow-hidden shadow-2xl border border-studio-700 flex flex-col">
            <button
              onClick={() => setPreviewAssetUrl(null)}
              className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-black/70 hover:bg-black text-white text-xs font-bold border border-white/20"
            >
              ✕ Close
            </button>
            <img
              src={previewAssetUrl}
              alt="High-Res Preview"
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
