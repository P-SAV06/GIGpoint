import React from 'react';
import { MediaItem } from '../api/client';
import { X, Film, Image as ImageIcon, Download } from 'lucide-react';

interface MediaPreviewModalProps {
  media: MediaItem | null;
  onClose: () => void;
}

export const MediaPreviewModal: React.FC<MediaPreviewModalProps> = ({ media, onClose }) => {
  if (!media) return null;

  const streamUrl = `/api/media/${media.id}/stream`;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4">
      {/* Top Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between py-3 px-4 text-xs text-white/80">
        <div className="flex items-center space-x-2 truncate pr-4">
          {media.type === 'VIDEO' ? (
            <Film className="w-4 h-4 text-[#2563EB]" />
          ) : (
            <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
          )}
          <span className="font-bold text-white truncate">{media.filename}</span>
          <span className="text-white/40">•</span>
          <span className="font-mono text-white/70">
            {media.width && media.height ? `${media.width}×${media.height}` : ''}
          </span>
          {media.durationSeconds && (
            <>
              <span className="text-white/40">•</span>
              <span className="font-mono text-white/70">{media.durationSeconds}s</span>
            </>
          )}
        </div>

        <div className="flex items-center space-x-3">
          <a
            href={streamUrl}
            download={media.filename}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </a>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="relative w-full max-w-5xl max-h-[80vh] flex items-center justify-center bg-black rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
        {media.type === 'VIDEO' ? (
          <video
            src={streamUrl}
            controls
            autoPlay
            className="max-w-full max-h-[75vh] object-contain"
          />
        ) : (
          <img
            src={streamUrl}
            alt={media.filename}
            className="max-w-full max-h-[75vh] object-contain"
          />
        )}
      </div>
    </div>
  );
};
