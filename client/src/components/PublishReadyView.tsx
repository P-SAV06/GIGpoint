import React, { useState, useEffect } from 'react';
import { Product, api } from '../api/client';
import {
  Award,
  CheckCircle2,
  Download,
  Package,
  Film,
  Image as ImageIcon,
  Layers,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface PublishReadyViewProps {
  products: Product[];
  selectedProduct: Product | null;
  onSelectProduct: (id: string) => void;
  onNavigate: (view: AppView) => void;
}

export const PublishReadyView: React.FC<PublishReadyViewProps> = ({
  products,
  selectedProduct,
  onSelectProduct,
  onNavigate,
}) => {
  const publishReadyProducts = products.filter((p) => p.status === 'PUBLISH_READY');

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              Publish Ready Campaign Vault
            </h2>
            <span className="badge-pill badge-success text-xs">
              {publishReadyProducts.length} Campaigns Approved
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Production-ready marketing campaigns that have passed full multi-modal QA and human sign-off.
          </p>
        </div>
      </div>

      {/* Main Grid of Approved Campaigns */}
      {publishReadyProducts.length === 0 ? (
        <div className="studio-card p-16 text-center text-xs space-y-3">
          <Award className="w-12 h-12 text-[#CBD5E1] mx-auto" />
          <h3 className="text-base font-extrabold text-[#172033]">No Approved Campaigns Yet</h3>
          <p className="text-[#64748B] max-w-sm mx-auto">
            Render your product marketing assets and approve them in the QA & Approval dashboard to see them here.
          </p>
          <button
            onClick={() => onNavigate('qa')}
            className="btn-primary text-xs py-2 px-4 mx-auto flex items-center space-x-1.5"
          >
            <span>Open QA & Approval</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publishReadyProducts.map((prod) => {
            const heroImage = prod.media && prod.media[0];

            return (
              <div
                key={prod.id}
                className="studio-card p-6 flex flex-col justify-between space-y-5 hover:border-[#A7F3D0] transition-all bg-white"
              >
                <div className="space-y-4">
                  {/* Hero Thumbnail */}
                  <div className="relative w-full h-48 rounded-xl bg-black overflow-hidden group">
                    {heroImage ? (
                      <img
                        src={`/api/media/${heroImage.id}/stream`}
                        alt={prod.productName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/50">
                        <Package className="w-8 h-8" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3 badge-pill badge-success text-[10px] shadow-sm backdrop-blur-md">
                      PUBLISH READY
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-[#172033] line-clamp-1">
                      {prod.productName}
                    </h3>
                    <div className="flex items-center space-x-2 text-xs text-[#64748B] mt-1">
                      <span className="font-extrabold text-[#172033]">
                        ₹{Number(prod.price).toLocaleString('en-IN')}
                      </span>
                      <span>•</span>
                      <span className="font-bold text-[#2563EB]">{prod.offer || 'Standard'}</span>
                      <span>•</span>
                      <span>{prod.category}</span>
                    </div>
                  </div>

                  {/* Campaign Assets Included */}
                  <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] space-y-2 text-xs">
                    <div className="text-[11px] font-bold text-[#475569] uppercase tracking-wider">
                      Included Package
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[#172033] font-semibold">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> 3x 9:16 Videos
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> 1:1 Feed Post
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> 9:16 Story Banner
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> 3-Slide Carousel
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      onSelectProduct(prod.id);
                      onNavigate('generated');
                    }}
                    className="btn-primary text-xs py-2 flex items-center justify-center space-x-1"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>View Assets</span>
                  </button>
                  <button
                    onClick={() => {
                      onSelectProduct(prod.id);
                      onNavigate('studio');
                    }}
                    className="btn-secondary text-xs py-2 flex items-center justify-center space-x-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Studio</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
