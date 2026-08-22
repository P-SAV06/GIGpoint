import React, { useState, useRef } from 'react';
import { UploadCloud, Film, Image as ImageIcon, CheckCircle, AlertCircle, Plus, X } from 'lucide-react';
import { api } from '../api/client';

interface MediaUploadZoneProps {
  productId: string;
  onUploadComplete: () => void;
}

interface UploadingFileState {
  id: string;
  file: File;
  name: string;
  size: number;
  type: 'IMAGE' | 'VIDEO';
  progress: number;
  status: 'QUEUED' | 'UPLOADING' | 'UPLOADED' | 'FAILED';
  error?: string;
}

export const MediaUploadZone: React.FC<MediaUploadZoneProps> = ({
  productId,
  onUploadComplete,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadingFileState[]>([]);
  const [isProcessingUploads, setIsProcessingUploads] = useState(false);
  const generalInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSelectedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processSelectedFiles(Array.from(e.target.files));
    }
    if (e.target) e.target.value = '';
  };

  const processSelectedFiles = async (files: File[]) => {
    const validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov', 'webm'];

    const newItems: UploadingFileState[] = files.map((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isVideo = ['mp4', 'mov', 'webm'].includes(ext);
      const isValid = validExtensions.includes(ext);

      return {
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        name: file.name,
        size: file.size,
        type: isVideo ? 'VIDEO' : 'IMAGE',
        progress: 0,
        status: isValid ? 'QUEUED' : 'FAILED',
        error: isValid ? undefined : `Unsupported format (.${ext})`,
      };
    });

    setUploadQueue((prev) => [...prev, ...newItems]);
    startSequentialUploads(newItems.filter((i) => i.status === 'QUEUED'));
  };

  const startSequentialUploads = async (items: UploadingFileState[]) => {
    setIsProcessingUploads(true);

    for (const item of items) {
      setUploadQueue((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: 'UPLOADING', progress: 0 } : i))
      );

      try {
        await api.uploadMediaWithProgress(
          productId,
          [item.file],
          (percent) => {
            setUploadQueue((prev) =>
              prev.map((i) => (i.id === item.id ? { ...i, progress: percent } : i))
            );
          }
        );

        setUploadQueue((prev) =>
          prev.map((i) =>
            i.id === item.id ? { ...i, status: 'UPLOADED', progress: 100 } : i
          )
        );
      } catch (err: any) {
        setUploadQueue((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, status: 'FAILED', error: err.message || 'Upload failed' }
              : i
          )
        );
      }
    }

    setIsProcessingUploads(false);
    onUploadComplete();
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const clearCompleted = () => {
    setUploadQueue((prev) => prev.filter((i) => i.status === 'UPLOADING' || i.status === 'QUEUED'));
  };

  return (
    <div className="space-y-4">
      {/* Hidden File Inputs */}
      <input
        ref={generalInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm"
        className="hidden"
        onChange={handleFileInputChange}
      />
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={handleFileInputChange}
      />
      <input
        ref={videoInputRef}
        type="file"
        multiple
        accept=".mp4,.mov,.webm"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Main Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-7 text-center transition-all ${
          isDragging
            ? 'border-[#2563EB] bg-[#EFF6FF] ring-4 ring-[#C7DBF7]/40'
            : 'border-[#CBD5E1] bg-[#FAF9F6] hover:border-[#2563EB] hover:bg-[#F1F5F9]'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] shadow-sm flex items-center justify-center text-[#2563EB]">
            <UploadCloud className="w-6 h-6" />
          </div>

          <div>
            <p className="text-sm font-extrabold text-[#172033]">
              Add product media (Any combination of images or videos)
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Drag & drop files here, or use the dedicated upload buttons below.
            </p>
          </div>

          {/* Dedicated Upload Action Buttons */}
          <div className="flex items-center space-x-3 pt-1">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="btn-secondary text-xs py-2 px-3.5 flex items-center space-x-1.5 shadow-sm"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>+ Add Images</span>
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="btn-secondary text-xs py-2 px-3.5 flex items-center space-x-1.5 shadow-sm"
            >
              <Film className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>+ Add Videos</span>
            </button>
            <button
              type="button"
              onClick={() => generalInputRef.current?.click()}
              className="btn-primary text-xs py-2 px-3.5 flex items-center space-x-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Browse All Files</span>
            </button>
          </div>

          <div className="flex items-center space-x-3 text-[11px] text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            <span>JPG, PNG, WEBP</span>
            <span>•</span>
            <span>MP4, MOV</span>
            <span>•</span>
            <span>Up to 500 MB per file</span>
          </div>
        </div>
      </div>

      {/* Active Upload Queue with Real Progress */}
      {uploadQueue.length > 0 && (
        <div className="studio-card p-4 space-y-3 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <h4 className="text-xs font-bold text-[#172033] uppercase tracking-wider">
                Upload Queue
              </h4>
              <span className="text-[11px] font-mono text-[#64748B]">
                ({uploadQueue.filter((q) => q.status === 'UPLOADED').length}/{uploadQueue.length} completed)
              </span>
            </div>

            {!isProcessingUploads && (
              <button
                onClick={clearCompleted}
                className="text-[11px] text-[#64748B] hover:text-[#172033] transition-colors"
              >
                Clear History
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {uploadQueue.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 truncate pr-2">
                    {item.type === 'VIDEO' ? (
                      <Film className="w-3.5 h-3.5 text-[#2563EB] flex-shrink-0" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED] flex-shrink-0" />
                    )}
                    <span className="font-bold text-[#172033] truncate">{item.name}</span>
                    <span className="text-[10px] text-[#64748B] font-mono">
                      ({formatBytes(item.size)})
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    {item.status === 'UPLOADING' && (
                      <span className="font-mono text-[#2563EB] text-[11px] font-bold">
                        {item.progress}%
                      </span>
                    )}

                    {item.status === 'UPLOADED' && (
                      <span className="flex items-center space-x-1 text-[11px] text-[#16A34A] font-bold">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Uploaded</span>
                      </span>
                    )}

                    {item.status === 'FAILED' && (
                      <span className="flex items-center space-x-1 text-[11px] text-[#DC2626] font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Failed</span>
                      </span>
                    )}

                    {item.status === 'QUEUED' && (
                      <span className="text-[11px] text-[#64748B] font-medium">Queued</span>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {item.status === 'UPLOADING' && (
                  <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] transition-all duration-150 rounded-full"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}

                {/* Error message */}
                {item.error && (
                  <p className="text-[10px] text-[#DC2626] pl-5">{item.error}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
