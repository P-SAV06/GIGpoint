import React from 'react';
import { HardwareInfo, Product } from '../api/client';
import { Sparkles, Cpu, Database, ChevronDown, Bell, Settings, User } from 'lucide-react';

interface HeaderProps {
  hardware: HardwareInfo | null;
  loadingHardware: boolean;
  products: Product[];
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  hardware,
  loadingHardware,
  products,
  selectedProductId,
  onSelectProduct,
  onOpenSettings,
}) => {
  const currentProduct = products.find((p) => p.id === selectedProductId);

  return (
    <header className="h-16 topbar-frosted px-6 flex items-center justify-between select-none z-30 sticky top-0">
      {/* Brand & Workspace Context */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-[#172033] flex items-center justify-center shadow-md shadow-slate-900/10">
            <Sparkles className="w-5 h-5 text-[#C7DBF7]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-[15px] font-extrabold text-[#172033] tracking-tight">
                KALADHAR
              </h1>
              <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-[#EBF3FC] text-[#2563EB] border border-[#C7DBF7]">
                AI ContentFlow
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#64748B]">Automated Luxury Handloom Studio</p>
          </div>
        </div>

        {/* Product Quick-Selector */}
        {products.length > 0 && (
          <div className="relative flex items-center">
            <div className="h-5 w-px bg-[#E2E8F0] mr-5 hidden md:block"></div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-[#64748B] hidden lg:inline">Active Product:</span>
              <div className="relative">
                <select
                  value={selectedProductId || ''}
                  onChange={(e) => onSelectProduct(e.target.value)}
                  className="appearance-none bg-white border border-[#E2E8F0] hover:border-[#C7DBF7] text-[#172033] text-xs font-bold rounded-lg pl-3 pr-8 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#C7DBF7] cursor-pointer shadow-sm transition-all max-w-[220px] truncate"
                >
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.productName} ({prod.status})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Controls: Hardware, Supabase, Actions */}
      <div className="flex items-center space-x-3">
        {/* GPU & Hardware Monitor Chip */}
        <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-xs shadow-sm">
          <Cpu className="w-3.5 h-3.5 text-[#2563EB]" />
          {loadingHardware ? (
            <span className="text-[#94A3B8]">Detecting GPU...</span>
          ) : hardware ? (
            <div className="flex items-center space-x-2 font-mono text-[11px]">
              <span className="font-bold text-[#172033]">{hardware.gpuName.replace('NVIDIA ', '')}</span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="text-[#2563EB] font-semibold">{Math.round(hardware.gpuVramMb / 1024)}GB</span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="text-[#16A34A] font-semibold">CUDA</span>
            </div>
          ) : (
            <span className="text-[#64748B]">RTX 3050 CUDA</span>
          )}
        </div>

        {/* Supabase Connection Indicator */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#475569] shadow-sm">
          <Database className="w-3.5 h-3.5 text-[#16A34A]" />
          <span className="font-medium text-[#172033] text-[11px]">Supabase</span>
          <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
        </div>

        {/* Settings Shortcut */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] border border-transparent hover:border-[#E2E8F0] transition-colors"
          title="System & AI Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* User Profile Pill */}
        <div className="flex items-center space-x-2 pl-2 border-l border-[#E2E8F0]">
          <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] border border-[#C7DBF7] flex items-center justify-center text-[#2563EB] font-bold text-xs shadow-sm">
            K
          </div>
          <span className="text-xs font-bold text-[#172033] hidden lg:inline">Kaladhar Studio</span>
        </div>
      </div>
    </header>
  );
};
