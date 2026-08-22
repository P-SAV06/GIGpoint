import React, { useState } from 'react';
import { Product } from '../api/client';
import {
  Package,
  Search,
  Plus,
  ArrowRight,
  Filter,
  Film,
  Sparkles,
  Clapperboard,
  CheckCircle2,
  Clock,
  Layers,
  Award,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface ProductsViewProps {
  products: Product[];
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenCreateModal: () => void;
  loading: boolean;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  selectedProductId,
  onSelectProduct,
  onNavigate,
  onOpenCreateModal,
  loading,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISH_READY' | 'DRAFT'>('ALL');

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL' ? true : p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
            Product Catalog
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Manage handloom products, view media counts, and launch multi-modal creative workflows.
          </p>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="btn-primary text-xs py-2.5 px-4 flex items-center space-x-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product name, fabric..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="studio-input pl-10 text-xs py-2"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <span className="text-xs font-semibold text-[#64748B] flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'ALL'
                ? 'bg-[#172033] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            All ({products.length})
          </button>
          <button
            onClick={() => setStatusFilter('PUBLISH_READY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'PUBLISH_READY'
                ? 'bg-[#16A34A] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            Publish Ready ({products.filter((p) => p.status === 'PUBLISH_READY').length})
          </button>
          <button
            onClick={() => setStatusFilter('DRAFT')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              statusFilter === 'DRAFT'
                ? 'bg-[#CA8A04] text-white shadow-sm'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
            }`}
          >
            Draft ({products.filter((p) => p.status === 'DRAFT').length})
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#64748B] text-xs">
          Loading catalog from Supabase...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="studio-card p-12 text-center space-y-4">
          <Package className="w-12 h-12 text-[#CBD5E1] mx-auto" />
          <div>
            <h3 className="text-base font-extrabold text-[#172033]">No products found</h3>
            <p className="text-xs text-[#64748B] mt-1">
              {searchQuery ? 'Try adjusting your search criteria.' : 'Create your first product to get started.'}
            </p>
          </div>
          <button onClick={onOpenCreateModal} className="btn-primary text-xs py-2 px-4 mx-auto">
            <Plus className="w-4 h-4 mr-1" /> Add Product
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((prod) => {
            const isSelected = prod.id === selectedProductId;
            const mediaCount = prod.media?.length || 0;
            const videoCount = prod.media?.filter((m) => m.type === 'VIDEO').length || 0;
            const imageCount = prod.media?.filter((m) => m.type === 'IMAGE').length || 0;
            const heroImage = prod.media && prod.media[0];

            return (
              <div
                key={prod.id}
                className={`studio-card p-5 flex flex-col justify-between space-y-4 transition-all ${
                  isSelected ? 'border-[#2563EB] ring-2 ring-[#C7DBF7]/60' : 'hover:border-[#C7DBF7]'
                }`}
              >
                {/* Product Card Top: Image + Info */}
                <div className="space-y-4">
                  <div className="relative w-full h-44 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] overflow-hidden group">
                    {heroImage ? (
                      <img
                        src={`/api/media/${heroImage.id}/stream`}
                        alt={prod.productName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#94A3B8] space-y-2">
                        <Package className="w-8 h-8" />
                        <span className="text-[11px] font-medium">No media uploaded</span>
                      </div>
                    )}

                    {/* Status Badge Overlay */}
                    <div className="absolute top-3 right-3">
                      <span
                        className={`badge-pill text-[10px] shadow-sm backdrop-blur-md ${
                          prod.status === 'PUBLISH_READY'
                            ? 'badge-success'
                            : prod.status === 'DRAFT'
                            ? 'badge-warning'
                            : 'badge-info'
                        }`}
                      >
                        {prod.status}
                      </span>
                    </div>

                    {/* Offer Tag */}
                    {prod.offer && (
                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#172033]/80 backdrop-blur-md text-white text-[11px] font-extrabold shadow-sm border border-white/20">
                        {prod.offer}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#172033] line-clamp-1">
                      {prod.productName}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">
                      {prod.description || 'Authentic handloom luxury product.'}
                    </p>
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div className="space-y-3 pt-3 border-t border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-lg font-extrabold text-[#172033]">
                      ₹{Number(prod.price).toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center space-x-2 text-[11px] text-[#64748B] font-semibold">
                      <span>{videoCount} videos</span>
                      <span>•</span>
                      <span>{imageCount} photos</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => {
                        onSelectProduct(prod.id);
                        onNavigate('studio');
                      }}
                      className="btn-primary text-xs py-2 flex items-center justify-center space-x-1"
                    >
                      <Clapperboard className="w-3.5 h-3.5" />
                      <span>Studio</span>
                    </button>
                    <button
                      onClick={() => {
                        onSelectProduct(prod.id);
                        onNavigate('qa');
                      }}
                      className="btn-secondary text-xs py-2 flex items-center justify-center space-x-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>QA & Review</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
