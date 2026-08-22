import React, { useState, useEffect } from 'react';
import {
  Product,
  VideoGeneration,
  MarketingContentData,
  api,
  GeneratedMarketingAsset,
} from '../api/client';
import {
  Layers,
  Film,
  Image as ImageIcon,
  Download,
  Play,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface GeneratedContentViewProps {
  product: Product;
  onRefreshProduct: () => void;
  onNavigate: (view: AppView) => void;
}

export const GeneratedContentView: React.FC<GeneratedContentViewProps> = ({
  product,
  onRefreshProduct,
  onNavigate,
}) => {
  const [videos, setVideos] = useState<VideoGeneration[]>([]);
  const [marketingContent, setMarketingContent] = useState<MarketingContentData | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; isVideo: boolean; title: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const videoData = await api.getGeneratedVideos(product.id);
      setVideos(videoData.latestVideos);

      const mData = await api.getMarketingContent(product.id);
      setMarketingContent(mData.data);
    } catch (err) {
      console.error('Failed to load generated content:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [product.id]);

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const copy = marketingContent?.copy;

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              Generated Marketing Content
            </h2>
            <span className="badge-pill badge-info text-xs">{product.productName}</span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Complete multi-platform campaign suite: 3 vertical videos, 5 static graphics, and grounded copy.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => onNavigate('studio')}
            className="btn-primary text-xs py-2.5 px-4 flex items-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Launch Studio Editor</span>
          </button>
        </div>
      </div>

      {/* Section 1: Generated 9:16 Vertical Videos */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#172033] flex items-center gap-2">
            <Film className="w-4 h-4 text-[#2563EB]" />
            <span>Vertical 9:16 Marketing Videos (1080×1920)</span>
          </h3>
          <span className="text-xs text-[#64748B] font-semibold">{videos.length} rendered</span>
        </div>

        {videos.length === 0 ? (
          <div className="studio-card p-8 text-center text-xs text-[#64748B]">
            No videos generated yet. Open Creative Studio to render.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {videos.map((vid) => (
              <div key={vid.id} className="studio-card p-4 space-y-3 hover:border-[#C7DBF7] transition-all">
                <div className="relative w-full aspect-[9/16] rounded-xl bg-black overflow-hidden group">
                  <video
                    src={`/api/generated-videos/${vid.id}/stream`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() =>
                        setPreviewMedia({
                          url: `/api/generated-videos/${vid.id}/stream`,
                          isVideo: true,
                          title: `${vid.strategyType || (vid as any).strategy_type} Video (v${vid.version})`,
                        })
                      }
                      className="p-4 rounded-full bg-white text-[#172033] shadow-xl hover:scale-110 transition-transform"
                    >
                      <Play className="w-5 h-5 ml-0.5" />
                    </button>
                  </div>
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#172033]/80 backdrop-blur-md text-white text-[10px] font-extrabold">
                    {vid.strategyType || (vid as any).strategy_type} (v{vid.version})
                  </div>
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[10px] font-mono">
                    1080×1920
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E2E8F0]">
                  <span className="font-bold text-[#172033]">{vid.strategyType || (vid as any).strategy_type} Strategy</span>
                  <span className="badge-pill badge-success text-[10px] py-0.5 px-2">Ready</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Static Marketing Graphics */}
      <div className="space-y-4 pt-4 border-t border-[#E2E8F0]">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#172033] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
            <span>Static Marketing Graphics</span>
          </h3>
          <span className="text-xs text-[#64748B] font-semibold">
            {marketingContent?.allAssets.length || 0} rendered
          </span>
        </div>

        {!marketingContent || marketingContent.allAssets.length === 0 ? (
          <div className="studio-card p-8 text-center text-xs text-[#64748B]">
            No static graphics generated yet. Open Creative Studio to render.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
            {marketingContent.allAssets.map((asset) => (
              <div key={asset.id} className="studio-card p-3 space-y-2 hover:border-[#DDD6FE] transition-all">
                <div className="relative w-full aspect-square rounded-xl bg-black overflow-hidden group">
                  <img
                    src={`/api/generated-assets/${asset.id}/stream`}
                    alt={asset.assetType}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() =>
                        setPreviewMedia({
                          url: `/api/generated-assets/${asset.id}/stream`,
                          isVideo: false,
                          title: asset.carouselSlideNumber
                            ? `Carousel Slide ${asset.carouselSlideNumber}`
                            : asset.assetType,
                        })
                      }
                      className="p-3 rounded-full bg-white text-[#172033] shadow-lg hover:scale-110 transition-transform"
                    >
                      <Play className="w-4 h-4 ml-0.5" />
                    </button>
                  </div>
                  <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#172033]/80 backdrop-blur-md text-white text-[10px] font-bold">
                    {asset.carouselSlideNumber ? `Slide ${asset.carouselSlideNumber}` : asset.assetType}
                  </div>
                </div>

                <div className="text-[11px] font-semibold text-[#172033] truncate">
                  {asset.carouselSlideNumber ? `Carousel Slide ${asset.carouselSlideNumber}` : asset.assetType}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Grounded Copy */}
      {copy && (
        <div className="space-y-4 pt-4 border-t border-[#E2E8F0]">
          <h3 className="text-base font-extrabold text-[#172033]">Catalog-Grounded Marketing Copy</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="studio-card p-5 space-y-2 md:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#475569]">Primary Long Caption</span>
                <button
                  onClick={() => handleCopyText(copy.primaryCaption, 'primary')}
                  className="text-xs font-bold text-[#2563EB] flex items-center gap-1 hover:underline"
                >
                  {copiedKey === 'primary' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'primary' ? 'Copied' : 'Copy Text'}</span>
                </button>
              </div>
              <p className="text-xs text-[#172033] leading-relaxed bg-[#FAF9F6] p-3 rounded-xl border border-[#E2E8F0]">
                {copy.primaryCaption}
              </p>
            </div>

            <div className="studio-card p-5 space-y-4">
              <div>
                <span className="text-xs font-bold text-[#475569] block mb-1">Short Social Hook</span>
                <p className="text-xs font-bold text-[#172033] bg-[#FAF9F6] p-2.5 rounded-lg border border-[#E2E8F0]">
                  {copy.shortCaption}
                </p>
              </div>

              <div>
                <span className="text-xs font-bold text-[#475569] block mb-1">Call to Action</span>
                <p className="text-xs font-bold text-[#2563EB] bg-[#EBF3FC] p-2.5 rounded-lg border border-[#C7DBF7]">
                  {copy.cta}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6">
          <div className="relative max-w-2xl w-full bg-[#172033] rounded-2xl overflow-hidden shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-white">
              <span className="font-bold text-sm">{previewMedia.title}</span>
              <button
                onClick={() => setPreviewMedia(null)}
                className="text-white/70 hover:text-white font-bold text-lg"
              >
                ✕
              </button>
            </div>
            <div className="w-full flex items-center justify-center bg-black rounded-xl overflow-hidden max-h-[70vh]">
              {previewMedia.isVideo ? (
                <video src={previewMedia.url} controls autoPlay className="max-h-[65vh] w-auto" />
              ) : (
                <img src={previewMedia.url} alt={previewMedia.title} className="max-h-[65vh] w-auto object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
