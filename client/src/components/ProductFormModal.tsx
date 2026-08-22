import React, { useState, useRef } from 'react';
import { api, Product } from '../api/client';
import {
  X,
  Sparkles,
  AlertCircle,
  Loader2,
  UploadCloud,
  Film,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductCreated: (product: Product) => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onProductCreated,
}) => {
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [offer, setOffer] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [stepStatus, setStepStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const allInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFilesAdded = (incomingFiles: FileList | null) => {
    if (!incomingFiles || incomingFiles.length === 0) return;
    const validExtensions = ['jpg', 'jpeg', 'png', 'webp', 'mp4', 'mov', 'webm'];
    const newValidFiles: File[] = [];

    Array.from(incomingFiles).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if (validExtensions.includes(ext)) {
        const alreadyExists = selectedFiles.some(
          (f) => f.name === file.name && f.size === file.size
        );
        if (!alreadyExists) {
          newValidFiles.push(file);
        }
      }
    });

    if (newValidFiles.length > 0) {
      setSelectedFiles((prev) => [...prev, ...newValidFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = productName.trim();
    const trimmedCategory = category.trim();
    const parsedPrice = parseFloat(price);

    if (!trimmedName) {
      setError('Product Name is required.');
      return;
    }
    if (!trimmedCategory) {
      setError('Category is required.');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Price must be a valid non-negative number.');
      return;
    }

    try {
      setLoading(true);
      setStepStatus('Creating product catalog record...');

      // 1. Create Product in DB
      const product = await api.createProduct({
        productName: trimmedName,
        category: trimmedCategory,
        price: parsedPrice,
        offer: offer.trim() || null,
        description: description.trim() || null,
      });

      // 2. Upload Attached Media if any
      if (selectedFiles.length > 0) {
        setStepStatus(`Uploading ${selectedFiles.length} media file(s)...`);
        await api.uploadMediaWithProgress(
          product.id,
          selectedFiles,
          (progress) => setUploadProgress(progress)
        );

        setStepStatus('Finalizing media catalog...');
        const fullProduct = await api.getProduct(product.id);
        onProductCreated(fullProduct);
      } else {
        onProductCreated(product);
      }

      // Reset form
      setProductName('');
      setCategory('');
      setPrice('');
      setOffer('');
      setDescription('');
      setSelectedFiles([]);
      setUploadProgress(null);
      setStepStatus(null);

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create product');
    } finally {
      setLoading(false);
      setUploadProgress(null);
      setStepStatus(null);
    }
  };

  const imageCount = selectedFiles.filter((f) =>
    ['jpg', 'jpeg', 'png', 'webp'].includes(f.name.split('.').pop()?.toLowerCase() || '')
  ).length;
  const videoCount = selectedFiles.filter((f) =>
    ['mp4', 'mov', 'webm'].includes(f.name.split('.').pop()?.toLowerCase() || '')
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Hidden File Inputs */}
      <input
        ref={allInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm"
        className="hidden"
        onChange={(e) => {
          handleFilesAdded(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          handleFilesAdded(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        multiple
        accept=".mp4,.mov,.webm"
        className="hidden"
        onChange={(e) => {
          handleFilesAdded(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="w-full max-w-xl max-h-[90vh] bg-white border border-[#E2E8F0] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#FAF9F6] flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-[#172033] text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-[#C7DBF7]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#172033]">
                Create New Product
              </h3>
              <p className="text-[11px] text-[#64748B]">Add a product & optionally attach photos or videos</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-[#64748B] hover:text-[#172033] p-1.5 rounded-lg hover:bg-[#F1F5F9] transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Name */}
          <div>
            <label className="block font-bold text-[#172033] mb-1">
              Product Title <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              disabled={loading}
              placeholder="e.g. Pure Kanchipuram Zari Silk Saree"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="studio-input"
            />
          </div>

          {/* Category & Price Row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-[#172033] mb-1">
                Category <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                disabled={loading}
                placeholder="e.g. Silk Saree"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="studio-input"
              />
            </div>
            <div>
              <label className="block font-bold text-[#172033] mb-1">
                Price (₹ INR) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                disabled={loading}
                placeholder="e.g. 18500"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="studio-input"
              />
            </div>
          </div>

          {/* Offer Tag */}
          <div>
            <label className="block font-bold text-[#172033] mb-1">
              Promotional Offer (Optional)
            </label>
            <input
              type="text"
              disabled={loading}
              placeholder="e.g. Flat 15% Off / Festive Exclusive"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              className="studio-input"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-[#172033] mb-1">
              Authentic Handloom Description
            </label>
            <textarea
              rows={2}
              disabled={loading}
              placeholder="e.g. Handwoven pure silk with authentic gold zari motifs and traditional GI certified weave."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="studio-input resize-none"
            />
          </div>

          {/* Product Media Ingestion Section */}
          <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-[#172033]">
                Attach Product Media <span className="text-[#64748B] font-normal">(Photos / Videos)</span>
              </label>
              {selectedFiles.length > 0 && (
                <span className="text-[11px] font-semibold text-[#2563EB]">
                  {imageCount > 0 && `${imageCount} Image${imageCount > 1 ? 's' : ''}`}
                  {imageCount > 0 && videoCount > 0 && ' • '}
                  {videoCount > 0 && `${videoCount} Video${videoCount > 1 ? 's' : ''}`}
                </span>
              )}
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilesAdded(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                isDragging
                  ? 'border-[#2563EB] bg-[#EFF6FF]'
                  : 'border-[#CBD5E1] bg-[#FAF9F6] hover:border-[#2563EB]'
              }`}
            >
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] shadow-sm flex items-center justify-center text-[#2563EB]">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#172033]">
                    Drag and drop product photos or videos here
                  </p>
                  <p className="text-[10px] text-[#64748B]">
                    JPG, PNG, WEBP, MP4, MOV • Any combination supported
                  </p>
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => imageInputRef.current?.click()}
                    className="btn-secondary text-[11px] py-1.5 px-3 flex items-center space-x-1"
                  >
                    <ImageIcon className="w-3 h-3 text-[#7C3AED]" />
                    <span>+ Add Photos</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => videoInputRef.current?.click()}
                    className="btn-secondary text-[11px] py-1.5 px-3 flex items-center space-x-1"
                  >
                    <Film className="w-3 h-3 text-[#2563EB]" />
                    <span>+ Add Videos</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => allInputRef.current?.click()}
                    className="btn-secondary text-[11px] py-1.5 px-3 flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Browse All</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Files Preview List */}
            {selectedFiles.length > 0 && (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {selectedFiles.map((file, idx) => {
                  const isVid = ['mp4', 'mov', 'webm'].includes(
                    file.name.split('.').pop()?.toLowerCase() || ''
                  );
                  return (
                    <div
                      key={`${file.name}-${idx}`}
                      className="p-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center space-x-2 truncate pr-2">
                        {isVid ? (
                          <Film className="w-3.5 h-3.5 text-[#2563EB] flex-shrink-0" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED] flex-shrink-0" />
                        )}
                        <span className="font-medium text-[#172033] truncate">
                          {file.name}
                        </span>
                        <span className="text-[10px] text-[#64748B] font-mono">
                          ({formatBytes(file.size)})
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => removeFile(idx)}
                        className="text-[#94A3B8] hover:text-[#DC2626] p-1 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upload Progress Status */}
          {loading && stepStatus && (
            <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[#1E40AF] font-bold">
                <span className="flex items-center space-x-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{stepStatus}</span>
                </span>
                {uploadProgress !== null && <span>{uploadProgress}%</span>}
              </div>
              {uploadProgress !== null && (
                <div className="w-full h-1.5 bg-[#DBEAFE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-150 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end space-x-3">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="btn-secondary text-xs py-2 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary text-xs py-2 px-5 flex items-center space-x-2"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {loading
                  ? 'Creating & Uploading...'
                  : selectedFiles.length > 0
                  ? `Create Product (${selectedFiles.length} files)`
                  : 'Create Product'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
