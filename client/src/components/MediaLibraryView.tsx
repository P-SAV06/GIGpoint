import React, { useState } from 'react';
import { Product, MediaItem, api } from '../api/client';
import {
  Film,
  Image as ImageIcon,
  Upload,
  Play,
  Trash2,
  Maximize2,
  FileText,
  Clock,
  HardDrive,
  Plus,
} from 'lucide-react';
import { MediaUploadZone } from './MediaUploadZone';
import { MediaPreviewModal } from './MediaPreviewModal';
import { AppView } from './Sidebar';

interface MediaLibraryViewProps {
  product: Product;
  onRefreshProduct: () => void;
  onNavigate: (view: AppView) => void;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  product,
  onRefreshProduct,
  onNavigate,
}) => {
  const [selectedMediaForPreview, setSelectedMediaForPreview] = useState<MediaItem | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | 'VIDEO' | 'IMAGE'>('ALL');

  const mediaList = product.media || [];
  const filteredMedia = mediaList.filter((m) => {
    if (filterType === 'ALL') return true;
    return m.type === filterType;
  });

  const handleDeleteMedia = async (mediaId: string) => {
    if (!confirm('Are you sure you want to delete this media item?')) return;
    try {
      await api.deleteMedia(mediaId);
      onRefreshProduct();
    } catch (err) {
      console.error('Failed to delete media:', err);
    }
  };

  const videoCount = mediaList.filter((m) => m.type === 'VIDEO').length;
  const imageCount = mediaList.filter((m) => m.type === 'IMAGE').length;

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              Media Asset Library
            </h2>
            <span className="badge-pill badge-info text-xs">Product: {product.productName}</span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Upload raw 4K/1080p saree videos and high-res studio photography for automated processing.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => onNavigate('analysis')}
            className="btn-primary text-xs py-2.5 px-4 flex items-center space-x-2"
          >
            <Film className="w-4 h-4" />
            <span>Run AI Media Analysis</span>
          </button>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="studio-card p-6">
        <h3 className="text-sm font-extrabold text-[#172033] mb-3">Upload Raw Assets</h3>
        <MediaUploadZone productId={product.id} onUploadComplete={onRefreshProduct} />
      </div>

      {/* Media Filter & Count Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'ALL'
                ? 'bg-[#172033] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            All Media ({mediaList.length})
          </button>
          <button
            onClick={() => setFilterType('VIDEO')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'VIDEO'
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            Videos ({videoCount})
          </button>
          <button
            onClick={() => setFilterType('IMAGE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filterType === 'IMAGE'
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            Studio Photos ({imageCount})
          </button>
        </div>

        <span className="text-xs text-[#64748B] font-medium">
          Showing {filteredMedia.length} of {mediaList.length} items
        </span>
      </div>

      {/* Media Grid */}
      {filteredMedia.length === 0 ? (
        <div className="studio-card p-12 text-center text-[#64748B] text-xs space-y-2">
          <Film className="w-10 h-10 text-[#CBD5E1] mx-auto" />
          <p className="font-bold text-[#172033]">No media uploaded yet</p>
          <p>Drag and drop raw product videos or images into the upload zone above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredMedia.map((media) => {
            const isVideo = media.type === 'VIDEO';
            const sizeMb = (media.fileSizeBytes / (1024 * 1024)).toFixed(1);

            return (
              <div
                key={media.id}
                className="studio-card p-3 flex flex-col justify-between space-y-3 group hover:border-[#C7DBF7] transition-all"
              >
                {/* Media Thumbnail Container */}
                <div className="relative w-full h-44 rounded-xl bg-black overflow-hidden flex items-center justify-center">
                  {isVideo ? (
                    <video
                      src={`/api/media/${media.id}/stream`}
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100"
                    />
                  ) : (
                    <img
                      src={`/api/media/${media.id}/stream`}
                      alt={media.filename}
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5">
                    <span
                      className={`badge-pill text-[10px] shadow-sm backdrop-blur-md ${
                        isVideo ? 'bg-[#172033]/80 text-white' : 'bg-[#7C3AED]/80 text-white'
                      }`}
                    >
                      {isVideo ? <Film className="w-3 h-3 mr-0.5" /> : <ImageIcon className="w-3 h-3 mr-0.5" />}
                      {media.type}
                    </span>
                  </div>

                  {/* Play / Inspect Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                    <button
                      onClick={() => setSelectedMediaForPreview(media)}
                      className="p-3 rounded-full bg-white text-[#172033] shadow-lg hover:scale-110 transition-transform"
                    >
                      <Play className="w-4 h-4 ml-0.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMedia(media.id)}
                      className="p-3 rounded-full bg-[#FEF2F2] text-[#DC2626] shadow-lg hover:scale-110 transition-transform"
                      title="Delete asset"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Duration Badge */}
                  {isVideo && media.durationSeconds && (
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[10px] font-mono">
                      {media.durationSeconds.toFixed(1)}s
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#172033] truncate" title={media.filename}>
                    {media.filename}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] font-medium">
                    <span>{media.width && media.height ? `${media.width}×${media.height}` : media.mimeType}</span>
                    <span>{sizeMb} MB</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Media Preview Modal */}
      {selectedMediaForPreview && (
        <MediaPreviewModal
          media={selectedMediaForPreview}
          onClose={() => setSelectedMediaForPreview(null)}
        />
      )}
    </div>
  );
};
