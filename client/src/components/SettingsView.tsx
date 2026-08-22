import React from 'react';
import { HardwareInfo } from '../api/client';
import {
  Sliders,
  Cpu,
  Database,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  HardDrive,
  Activity,
  Terminal,
} from 'lucide-react';

interface SettingsViewProps {
  hardware: HardwareInfo | null;
  loadingHardware: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  hardware,
  loadingHardware,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#E2E8F0]">
        <div className="flex items-center space-x-2">
          <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
            System & AI Engine Settings
          </h2>
          <span className="badge-pill badge-info text-xs">On-Premise GPU Accelerated</span>
        </div>
        <p className="text-xs text-[#64748B] mt-1">
          Hardware configuration, GPU VRAM budget, active AI vision models, and Supabase telemetry.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Hardware & GPU Profile */}
        <div className="studio-card p-6 space-y-5 bg-white">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <h3 className="text-base font-extrabold text-[#172033] flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#2563EB]" />
              <span>Hardware & CUDA Acceleration</span>
            </h3>
            <span className="badge-pill badge-success text-[10px]">CUDA Active</span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
              <span className="text-[#64748B]">GPU Device:</span>
              <span className="font-extrabold text-[#172033]">
                {hardware?.gpuName || 'NVIDIA GeForce RTX 3050 6GB Laptop GPU'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
              <span className="text-[#64748B]">Dedicated VRAM:</span>
              <span className="font-extrabold text-[#2563EB]">
                {hardware ? `${(hardware.gpuVramMb / 1024).toFixed(1)} GB` : '6.0 GB'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
              <span className="text-[#64748B]">CUDA Driver Runtime:</span>
              <span className="font-mono font-bold text-[#172033]">
                {hardware?.cudaVersion || '13.0 / 12.1'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
              <span className="text-[#64748B]">Host CPU:</span>
              <span className="font-bold text-[#172033]">
                {hardware?.cpu || '12th Gen Intel Core i5-12450H (12 Cores)'}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#F1F5F9]">
              <span className="text-[#64748B]">System Memory (RAM):</span>
              <span className="font-bold text-[#172033]">
                {hardware ? `${hardware.totalRamGb.toFixed(1)} GB` : '24.0 GB'}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#64748B]">Operating System:</span>
              <span className="font-bold text-[#172033]">{hardware?.os || 'Windows 11'}</span>
            </div>
          </div>
        </div>

        {/* Local AI Model Stack */}
        <div className="studio-card p-6 space-y-5 bg-white">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
            <h3 className="text-base font-extrabold text-[#172033] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7C3AED]" />
              <span>Active AI Models Registry</span>
            </h3>
            <span className="badge-pill badge-info text-[10px]">100% Commercial MIT/Apache</span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#172033]">Microsoft Florence-2 Base</span>
                <span className="badge-pill badge-success text-[10px] py-0.5">GPU (460MB VRAM)</span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Task: &lt;OD&gt; Object Detection, &lt;DENSE_REGION_CAPTION&gt;, and smart vertical cropping. (MIT License)
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#172033]">EasyOCR (CRAFT + ResNet)</span>
                <span className="badge-pill badge-success text-[10px] py-0.5">GPU (280MB VRAM)</span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Task: Visual text extraction & automated price/offer verification. (Apache-2.0 License)
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E2E8F0] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#172033]">OpenCV Quality Analyzer</span>
                <span className="badge-pill badge-info text-[10px] py-0.5">CPU</span>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Task: Laplacian variance (sharpness), RGB/HSV histograms, exposure checks. (Apache-2.0 License)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
