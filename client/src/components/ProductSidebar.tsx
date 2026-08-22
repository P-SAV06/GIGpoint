import React, { useState } from 'react';
import { Product } from '../api/client';
import { Plus, Package, Search, Film, Image as ImageIcon } from 'lucide-react';

interface ProductSidebarProps {
  products: Product[];
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  onOpenCreateModal: () => void;
  loading: boolean;
}

export const ProductSidebar: React.FC<ProductSidebarProps> = ({
  products,
  selectedProductId,
  onSelectProduct,
  onOpenCreateModal,
  loading,
}) => {
  const [search, setSearch] = useState('');

  const filtered = products.filter(
    (p) =>
      p.productName.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <aside className="w-80 bg-studio-900 border-r border-studio-800 flex flex-col h-[calc(100vh-4rem)] select-none">
      {/* Sidebar Header & Action */}
      <div className="p-4 border-b border-studio-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Package className="w-4 h-4 text-brand-400" />
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
              Products
            </h2>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full bg-studio-800 text-studio-400 font-mono">
            {products.length}
          </span>
        </div>

        <button
          onClick={onOpenCreateModal}
          className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs transition-all shadow-md shadow-brand-900/20 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>New Product</span>
        </button>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-studio-500" />
          <input
            type="text"
            placeholder="Filter products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-studio-950 border border-studio-800 rounded-md text-studio-200 placeholder-studio-500 focus:outline-none focus:border-brand-500 transition-colors"
          />
        </div>
      </div>

      {/* Product List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {loading ? (
          <div className="p-6 text-center text-xs text-studio-500">Loading catalog...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-studio-500 space-y-2">
            <p>No products found.</p>
            <p className="text-[11px] text-studio-600">Create a product to begin media ingestion.</p>
          </div>
        ) : (
          filtered.map((product) => {
            const isSelected = product.id === selectedProductId;
            return (
              <button
                key={product.id}
                onClick={() => onSelectProduct(product.id)}
                className={`w-full text-left p-3 rounded-lg border transition-all text-xs ${
                  isSelected
                    ? 'bg-studio-800 border-brand-500/80 shadow-md shadow-brand-950/50'
                    : 'bg-studio-950/60 border-studio-800/60 hover:bg-studio-850 hover:border-studio-700 text-studio-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-semibold text-studio-100 truncate pr-2">
                    {product.productName}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                      product.status === 'READY_FOR_PROCESSING'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                        : 'bg-studio-800 text-studio-400'
                    }`}
                  >
                    {product.status}
                  </span>
                </div>

                <div className="flex items-center justify-between mt-2 text-[11px] text-studio-400">
                  <span className="truncate max-w-[120px]">{product.category}</span>
                  <span className="font-mono text-studio-300 font-medium">
                    ₹{product.price.toLocaleString()}
                  </span>
                </div>

                {product.offer && (
                  <div className="mt-1.5">
                    <span className="inline-block px-1.5 py-0.5 text-[10px] bg-amber-950/70 text-amber-300 border border-amber-800/50 rounded">
                      {product.offer}
                    </span>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
