import React, { useState } from 'react';
import { MediaItem } from '../api/client';
import { Film, Image as ImageIcon, Trash2, Play, Maximize2, Clock, CheckCircle } from 'lucide-react';

interface MediaCardProps {
  media: MediaItem;
  onPreview: (media: MediaItem) => void;
  onDelete: (id: string) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({ media, onPreview, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const formatDuration = (sec: number | null): string => {
    if (sec === null || sec === undefined) return '--:--';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    try {
      setIsDeleting(true);
      await onDelete(media.id);
    } catch {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  const streamUrl = `/api/media/${media.id}/stream`;

  return (
    <div
      onClick={() => onPreview(media)}
      className="group relative bg-studio-900 border border-studio-800 rounded-xl overflow-hidden cursor-pointer hover:border-brand-500/60 hover:shadow-lg hover:shadow-brand-950/40 transition-all flex flex-col"
    >
      {/* Media Preview Container */}
      <div className="relative aspect-video w-full bg-studio-950 flex items-center justify-center overflow-hidden">
        {media.type === 'VIDEO' ? (
          <>
            <video
              src={streamUrl}
              preload="metadata"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 pointer-events-none"
            />
            {/* Play Overlay */}
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-brand-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <Play className="w-5 h-5 fill-current ml-0.5" />
              </div>
            </div>

            {/* Video Duration Badge */}
            {media.durationSeconds !== null && (
              <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/80 backdrop-blur-sm rounded text-[10px] font-mono text-studio-200 flex items-center space-x-1">
                <Clock className="w-2.5 h-2.5" />
                <span>{formatDuration(media.durationSeconds)}</span>
              </div>
            )}
          </>
        ) : (
          <>
            <img
              src={streamUrl}
              alt={media.filename}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="w-9 h-9 rounded-full bg-studio-900/80 text-white flex items-center justify-center backdrop-blur-sm shadow">
                <Maximize2 className="w-4 h-4" />
              </div>
            </div>
          </>
        )}

        {/* Type Badge */}
        <div className="absolute top-2 left-2 flex items-center space-x-1 px-1.5 py-0.5 rounded bg-studio-950/80 backdrop-blur-sm border border-studio-800 text-[10px] font-semibold text-studio-300">
          {media.type === 'VIDEO' ? (
            <Film className="w-3 h-3 text-brand-400" />
          ) : (
            <ImageIcon className="w-3 h-3 text-emerald-400" />
          )}
          <span>{media.type}</span>
        </div>
      </div>

      {/* Media Info Footer */}
      <div className="p-3 bg-studio-900 flex-1 flex flex-col justify-between space-y-2">
        <div className="flex items-start justify-between">
          <span
            className="text-xs font-medium text-studio-200 truncate pr-2"
            title={media.filename}
          >
            {media.filename}
          </span>

          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className={`p-1.5 rounded transition-all text-xs flex items-center space-x-1 ${
              confirmDelete
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'text-studio-500 hover:text-red-400 hover:bg-studio-800'
            }`}
            title={confirmDelete ? 'Click again to confirm delete' : 'Delete media'}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {confirmDelete && <span className="text-[10px] font-bold">Confirm</span>}
          </button>
        </div>

        {/* Metadata Details */}
        <div className="flex items-center justify-between text-[11px] font-mono text-studio-400 border-t border-studio-800/80 pt-2">
          <span>
            {media.width && media.height ? `${media.width}x${media.height}` : 'Auto'}
          </span>
          <span>{formatBytes(media.fileSizeBytes)}</span>
          <span className="flex items-center space-x-1 text-emerald-400 text-[10px]">
            <CheckCircle className="w-3 h-3" />
            <span>Ready</span>
          </span>
        </div>
      </div>
    </div>
  );
};
