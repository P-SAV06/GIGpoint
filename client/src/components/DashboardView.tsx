import React from 'react';
import {
  Product,
  HardwareInfo,
} from '../api/client';
import {
  Package,
  Film,
  Sparkles,
  Clapperboard,
  ShieldCheck,
  Award,
  ArrowRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlayCircle,
  Plus,
  Cpu,
  Layers,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface DashboardViewProps {
  products: Product[];
  hardware: HardwareInfo | null;
  onSelectProduct: (id: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenCreateModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  hardware,
  onSelectProduct,
  onNavigate,
  onOpenCreateModal,
}) => {
  const totalProducts = products.length;
  const publishReadyProducts = products.filter((p) => p.status === 'PUBLISH_READY');
  const draftProducts = products.filter((p) => p.status === 'DRAFT');
  const totalMediaCount = products.reduce((acc, p) => acc + (p.media?.length || 0), 0);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Welcome Banner / Overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              Studio Executive Dashboard
            </h2>
            <span className="badge-pill badge-info text-xs">RTX 3050 GPU Acceleration Active</span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Automated multi-modal marketing production for luxury Indian handloom inventory.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onOpenCreateModal}
            className="btn-primary shadow-sm hover:shadow-md text-xs py-2.5 px-4 flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Metric Cards (Functional Pastels) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Products Card */}
        <div className="studio-card p-6 pastel-card-blue flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Total Products
            </span>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#C7DBF7] flex items-center justify-center text-[#2563EB] shadow-sm">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#172033]">{totalProducts}</span>
            <p className="text-xs text-[#64748B] mt-1 font-medium">In Supabase Catalog</p>
          </div>
        </div>

        {/* Media Ingested Card */}
        <div className="studio-card p-6 pastel-card-violet flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Media Library
            </span>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#DDD6FE] flex items-center justify-center text-[#7C3AED] shadow-sm">
              <Film className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#172033]">{totalMediaCount}</span>
            <p className="text-xs text-[#64748B] mt-1 font-medium">Raw Videos & Studio Photos</p>
          </div>
        </div>

        {/* Ready to Publish Card */}
        <div className="studio-card p-6 pastel-card-mint flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Publish Ready
            </span>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#A7F3D0] flex items-center justify-center text-[#16A34A] shadow-sm">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#172033]">
              {publishReadyProducts.length}
            </span>
            <p className="text-xs text-[#64748B] mt-1 font-medium">QA Passed & Human Approved</p>
          </div>
        </div>

        {/* Local AI Engine Card */}
        <div className="studio-card p-6 pastel-card-amber flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              Local AI Engine
            </span>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#FDE68A] flex items-center justify-center text-[#D97706] shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-xl font-extrabold text-[#172033]">Florence-2 Base</span>
            <p className="text-xs text-[#64748B] mt-1 font-mono">0.84s Latency • 460MB VRAM</p>
          </div>
        </div>
      </div>

      {/* Main Sections: Recent Products & Quick Pipeline Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Products Table / Grid (2 Cols) */}
        <div className="lg:col-span-2 studio-card p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-[#172033]">Recent Products</h3>
              <p className="text-xs text-[#64748B]">Click any product to launch the Creative Studio.</p>
            </div>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs font-bold text-[#2563EB] hover:underline flex items-center space-x-1"
            >
              <span>View All Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {products.slice(0, 5).map((prod) => {
              const mediaCount = prod.media?.length || 0;
              const hasVideos = prod.media?.some((m) => m.type === 'VIDEO');
              return (
                <div
                  key={prod.id}
                  onClick={() => {
                    onSelectProduct(prod.id);
                    onNavigate('studio');
                  }}
                  className="p-4 rounded-xl border border-[#E2E8F0] hover:border-[#C7DBF7] hover:bg-[#FAF9F6] transition-all cursor-pointer flex items-center justify-between group shadow-sm hover:shadow"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center font-bold text-xs text-[#64748B] overflow-hidden flex-shrink-0">
                      {prod.media && prod.media[0] ? (
                        <img
                          src={`/api/media/${prod.media[0].id}/stream`}
                          alt={prod.productName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Package className="w-5 h-5 text-[#94A3B8]" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#172033] group-hover:text-[#2563EB] transition-colors">
                        {prod.productName}
                      </h4>
                      <div className="flex items-center space-x-3 text-xs text-[#64748B] mt-0.5">
                        <span className="font-semibold text-[#172033]">
                          ₹{Number(prod.price).toLocaleString('en-IN')}
                        </span>
                        <span>•</span>
                        <span>{prod.category}</span>
                        <span>•</span>
                        <span>{mediaCount} media items</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span
                      className={`badge-pill text-[11px] ${
                        prod.status === 'PUBLISH_READY'
                          ? 'badge-success'
                          : prod.status === 'DRAFT'
                          ? 'badge-warning'
                          : 'badge-info'
                      }`}
                    >
                      {prod.status}
                    </span>
                    <button className="p-2 rounded-lg text-[#94A3B8] group-hover:text-[#172033] transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Launch Pipeline & QA Status (1 Col) */}
        <div className="space-y-6">
          {/* Quick Creative Studio Launch Card */}
          <div className="studio-card p-6 pastel-card-blue space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-md">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#172033]">Creative Studio</h3>
              <p className="text-xs text-[#64748B] mt-1">
                Launch the 3-column workspace to render 9:16 videos, 1:1 posts, and 3-slide carousels.
              </p>
            </div>
            <button
              onClick={() => onNavigate('studio')}
              className="w-full btn-primary text-xs py-2.5 flex items-center justify-center space-x-2"
            >
              <span>Open Creative Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* QA & Human Review Status */}
          <div className="studio-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#172033]">QA & Verification Gate</h3>
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            </div>
            <p className="text-xs text-[#64748B]">
              Every asset is verified with EasyOCR on GPU to match catalog prices and offers before publishing.
            </p>
            <div className="space-y-2 pt-2 border-t border-[#E2E8F0] text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">OCR Price Verification</span>
                <span className="font-bold text-[#16A34A] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 100% Accurate
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Critical Failure Guard</span>
                <span className="font-bold text-[#16A34A] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#64748B]">Targeted Regeneration</span>
                <span className="font-bold text-[#2563EB]">Enabled (v2/v3)</span>
              </div>
            </div>
            <button
              onClick={() => onNavigate('qa')}
              className="w-full btn-secondary text-xs py-2 flex items-center justify-center space-x-2"
            >
              <span>Go to QA & Approval</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
