import React from 'react';
import {
  LayoutDashboard,
  Package,
  Film,
  Sparkles,
  Clapperboard,
  Layers,
  ShieldCheck,
  Award,
  Sliders,
  Plus,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { Product } from '../api/client';

export type AppView =
  | 'dashboard'
  | 'products'
  | 'media'
  | 'analysis'
  | 'studio'
  | 'generated'
  | 'qa'
  | 'publish'
  | 'settings';

interface SidebarProps {
  currentView: AppView;
  onSelectView: (view: AppView) => void;
  products: Product[];
  selectedProduct: Product | null;
  onOpenCreateModal: () => void;
  totalProductsCount: number;
  readyToPublishCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  products,
  selectedProduct,
  onOpenCreateModal,
  totalProductsCount,
  readyToPublishCount,
}) => {
  const navItems: { id: AppView; label: string; icon: React.FC<{ className?: string }>; count?: number; badgeColor?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package, count: totalProductsCount },
    { id: 'media', label: 'Media Library', icon: Film },
    { id: 'analysis', label: 'AI Analysis', icon: Sparkles },
    { id: 'studio', label: 'Creative Studio', icon: Clapperboard },
    { id: 'generated', label: 'Generated Content', icon: Layers },
    { id: 'qa', label: 'QA & Approval', icon: ShieldCheck },
    { id: 'publish', label: 'Publish Ready', icon: Award, count: readyToPublishCount, badgeColor: 'bg-[#DCFCE7] text-[#16A34A]' },
    { id: 'settings', label: 'Settings & GPU', icon: Sliders },
  ];

  return (
    <aside className="w-64 bg-white border-r border-[#E2E8F0] flex flex-col justify-between select-none z-20 flex-shrink-0">
      {/* Top Section: Navigation Links */}
      <div className="p-4 flex flex-col space-y-6 overflow-y-auto">
        {/* Quick Action Button */}
        <div>
          <button
            onClick={onOpenCreateModal}
            className="w-full btn-primary shadow-sm hover:shadow-md text-xs py-2.5 flex items-center justify-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Product</span>
          </button>
        </div>

        {/* Navigation Menu */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] mb-2">
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#EBF3FC] text-[#172033] shadow-sm font-bold border border-[#C7DBF7]'
                    : 'text-[#475569] hover:bg-[#FAF9F6] hover:text-[#172033]'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#2563EB]' : 'text-[#64748B]'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.badgeColor || 'bg-[#F1F5F9] text-[#475569]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Product Quick Card */}
        {selectedProduct && (
          <div className="p-3.5 rounded-2xl pastel-card-blue flex flex-col space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                Active In Workspace
              </span>
              <span
                className={`badge-pill text-[10px] py-0.5 px-2 ${
                  selectedProduct.status === 'PUBLISH_READY'
                    ? 'badge-success'
                    : selectedProduct.status === 'DRAFT'
                    ? 'badge-warning'
                    : 'badge-info'
                }`}
              >
                {selectedProduct.status}
              </span>
            </div>
            <p className="text-xs font-bold text-[#172033] line-clamp-1">
              {selectedProduct.productName}
            </p>
            <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1 border-t border-[#DBEAFE]">
              <span className="font-semibold text-[#172033]">
                ₹{Number(selectedProduct.price).toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-[#2563EB] font-bold">
                {selectedProduct.offer || 'Standard'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-[#E2E8F0] bg-[#FAF9F6]">
        <div className="flex items-center justify-between text-[11px] text-[#64748B]">
          <span className="font-medium">ContentFlow v2.0</span>
          <span className="text-[#16A34A] font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span> Local GPU
          </span>
        </div>
      </div>
    </aside>
  );
};
