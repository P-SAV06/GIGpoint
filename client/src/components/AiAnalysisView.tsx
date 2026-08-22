import React, { useState, useEffect } from 'react';
import { Product, ClipAnalysis, api, ProcessingJob } from '../api/client';
import {
  Sparkles,
  Award,
  Film,
  Zap,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface AiAnalysisViewProps {
  product: Product;
  onRefreshProduct: () => void;
  onNavigate: (view: AppView) => void;
}

export const AiAnalysisView: React.FC<AiAnalysisViewProps> = ({
  product,
  onRefreshProduct,
  onNavigate,
}) => {
  const [analyses, setAnalyses] = useState<ClipAnalysis[]>([]);
  const [activeJob, setActiveJob] = useState<ProcessingJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [isTriggeringJob, setIsTriggeringJob] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState<ClipAnalysis | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await api.getClipAnalyses(product.id);
      setAnalyses(data.analyses);
      setActiveJob(data.job);
      if (data.analyses.length > 0 && !selectedAnalysis) {
        setSelectedAnalysis(data.analyses[0]);
      }
    } catch (err) {
      console.error('Failed to load clip analyses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [product.id]);

  const handleStartAnalysis = async () => {
    try {
      setIsTriggeringJob(true);
      await api.startProcessing(product.id);
      onRefreshProduct();
      await loadData();
    } catch (err) {
      console.error('Failed to start analysis job:', err);
    } finally {
      setIsTriggeringJob(false);
    }
  };

  const topClip = analyses.length > 0 ? analyses[0] : null;

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header & Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              AI Vision & Clip Intelligence
            </h2>
            <span className="badge-pill badge-info text-xs">Model: Microsoft Florence-2 Base</span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            GPU-accelerated semantic feature extraction, object detection, and composite clip ranking.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleStartAnalysis}
            disabled={isTriggeringJob}
            className="btn-primary text-xs py-2.5 px-4 flex items-center space-x-2 shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isTriggeringJob ? 'Starting AI Pipeline...' : 'Run New AI Analysis'}</span>
          </button>
        </div>
      </div>

      {/* Top Intelligence Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Model Card */}
        <div className="studio-card p-5 pastel-card-blue flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Vision Engine
            </span>
            <Cpu className="w-4 h-4 text-[#2563EB]" />
          </div>
          <div>
            <div className="text-base font-extrabold text-[#172033]">
              {topClip?.modelName || 'Florence-2 Base'}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5 font-mono">
              CUDA Acceleration • 0.84s Latency • FP16
            </p>
          </div>
        </div>

        {/* Top Quality Score Card */}
        <div className="studio-card p-5 pastel-card-mint flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Top Clip Composite Score
            </span>
            <Award className="w-4 h-4 text-[#16A34A]" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-[#172033]">
              {topClip ? `${Number(topClip.finalScore).toFixed(1)} / 100` : 'Pending'}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Laplacian Sharpness (40%) + Prominence (35%) + Composition (25%)
            </p>
          </div>
        </div>

        {/* Smart Crop Framing Card */}
        <div className="studio-card p-5 pastel-card-violet flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              Product Localization
            </span>
            <Layers className="w-4 h-4 text-[#7C3AED]" />
          </div>
          <div>
            <div className="text-base font-extrabold text-[#172033]">
              Product-Aware Smart Cropping
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Centers 9:16 safe-zone directly onto authentic saree motifs.
            </p>
          </div>
        </div>
      </div>

      {/* Main Analysis Body: Ranked Clips List + Detailed Breakdown */}
      {loading ? (
        <div className="studio-card p-12 text-center text-xs text-[#64748B]">
          Loading clip analyses...
        </div>
      ) : analyses.length === 0 ? (
        <div className="studio-card p-12 text-center text-xs space-y-3">
          <Sparkles className="w-10 h-10 text-[#CBD5E1] mx-auto" />
          <p className="font-bold text-sm text-[#172033]">No Clip Analyses Found</p>
          <p className="text-[#64748B] max-w-sm mx-auto">
            Upload raw product videos and click 'Run New AI Analysis' to extract representative frames and rank clips.
          </p>
          <button onClick={handleStartAnalysis} className="btn-primary text-xs py-2 px-4 mx-auto">
            Run AI Analysis
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Column 1 & 2: Ranked Clips */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-base font-extrabold text-[#172033]">
              Ranked Candidate Clips ({analyses.length})
            </h3>

            <div className="space-y-4">
              {analyses.map((clip, index) => {
                const isSelected = selectedAnalysis?.id === clip.id;
                const heroFrame = clip.representativeFrames && clip.representativeFrames[0];

                return (
                  <div
                    key={clip.id}
                    onClick={() => setSelectedAnalysis(clip)}
                    className={`studio-card p-5 flex flex-col sm:flex-row gap-5 cursor-pointer transition-all ${
                      isSelected ? 'border-[#2563EB] ring-2 ring-[#C7DBF7]/60 bg-white' : 'hover:border-[#C7DBF7]'
                    }`}
                  >
                    {/* Thumbnail / Frame */}
                    <div className="w-full sm:w-48 h-32 rounded-xl bg-black overflow-hidden flex-shrink-0 relative group">
                      {heroFrame ? (
                        <img
                          src={`/storage/${heroFrame.relativePath.replace(/\\/g, '/')}`}
                          alt={`Clip Rank ${clip.rank || index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/50 text-xs">
                          <Film className="w-6 h-6" />
                        </div>
                      )}

                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#172033]/90 text-white font-extrabold text-xs shadow">
                        #{clip.rank || index + 1}
                      </div>

                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-white text-[10px] font-mono">
                        {clip.shotType}
                      </div>
                    </div>

                    {/* Clip Details */}
                    <div className="flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-extrabold text-[#172033]">
                            Candidate Clip #{clip.rank || index + 1}
                          </span>
                          <span className="text-base font-extrabold text-[#2563EB]">
                            {Number(clip.finalScore).toFixed(1)} / 100
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-1 leading-relaxed line-clamp-2">
                          {clip.reason || 'High visual clarity and clear handloom texture prominence.'}
                        </p>
                      </div>

                      {/* Score Metrics Strip */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] text-center">
                        <div className="p-1.5 rounded-lg bg-[#FAF9F6]">
                          <span className="text-[10px] text-[#64748B] block">Sharpness</span>
                          <span className="text-xs font-bold text-[#172033]">
                            {Number(clip.sharpness).toFixed(0)}
                          </span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-[#FAF9F6]">
                          <span className="text-[10px] text-[#64748B] block">Prominence</span>
                          <span className="text-xs font-bold text-[#16A34A]">
                            {Number(clip.productProminenceScore).toFixed(0)}%
                          </span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-[#FAF9F6]">
                          <span className="text-[10px] text-[#64748B] block">Exposure</span>
                          <span className="text-xs font-bold text-[#172033]">
                            {Number(clip.exposureScore).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 3: Selected Clip Deep Inspection */}
          <div>
            {selectedAnalysis ? (
              <div className="studio-card p-6 space-y-5 sticky top-24">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                  <h3 className="text-sm font-extrabold text-[#172033]">
                    Clip #{selectedAnalysis.rank || 1} Deep Metrics
                  </h3>
                  <span className="badge-pill badge-info text-[10px]">
                    {selectedAnalysis.shotType}
                  </span>
                </div>

                {/* Suitability Scores */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#475569] uppercase tracking-wider block">
                    Format Suitabilities
                  </span>
                  <div className="space-y-2 text-xs">
                    <div>
                      <div className="flex justify-between font-semibold mb-1">
                        <span>Showcase Video</span>
                        <span className="text-[#2563EB]">{Number(selectedAnalysis.showcaseSuitability).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2563EB] rounded-full"
                          style={{ width: `${selectedAnalysis.showcaseSuitability}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold mb-1">
                        <span>Luxury Cinematic</span>
                        <span className="text-[#7C3AED]">{Number(selectedAnalysis.luxurySuitability).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#7C3AED] rounded-full"
                          style={{ width: `${selectedAnalysis.luxurySuitability}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-semibold mb-1">
                        <span>Offer / Promo</span>
                        <span className="text-[#16A34A]">{Number(selectedAnalysis.offerSuitability).toFixed(0)}%</span>
                      </div>
                      <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#16A34A] rounded-full"
                          style={{ width: `${selectedAnalysis.offerSuitability}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Launch Studio with this clip */}
                <button
                  onClick={() => onNavigate('studio')}
                  className="w-full btn-primary text-xs py-2.5 flex items-center justify-center space-x-2 shadow-sm"
                >
                  <span>Open in Creative Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="studio-card p-6 text-center text-xs text-[#64748B]">
                Select a clip to view metrics.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
