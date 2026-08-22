import React, { useState } from 'react';
import { ClipAnalysis, ShotType } from '../api/client';
import {
  Award,
  Sparkles,
  Activity,
  Film,
  Layers,
  ArrowUpDown,
  CheckCircle,
  SlidersHorizontal,
  Eye,
  Crown,
  Tag,
  Monitor,
  Info,
} from 'lucide-react';

interface AnalysisDashboardProps {
  analyses: ClipAnalysis[];
  onSelectClipForPreview?: (clip: ClipAnalysis) => void;
}

type SortField =
  | 'finalScore'
  | 'productVisibilityScore'
  | 'luxurySuitability'
  | 'showcaseSuitability'
  | 'offerSuitability'
  | 'technicalScore';

export const AnalysisDashboard: React.FC<AnalysisDashboardProps> = ({ analyses }) => {
  const [sortBy, setSortBy] = useState<SortField>('finalScore');
  const [filterShotType, setFilterShotType] = useState<string>('ALL');

  if (!analyses || analyses.length === 0) {
    return null;
  }

  // Filter & Sort
  const filtered = analyses.filter((c) => {
    if (filterShotType === 'ALL') return true;
    return c.shotType === filterShotType;
  });

  const sorted = [...filtered].sort((a, b) => {
    return (b[sortBy] as number) - (a[sortBy] as number);
  });

  const getRankBadge = (rank: number | null) => {
    if (!rank) return null;
    if (rank === 1) {
      return (
        <span className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 font-bold text-xs shadow-lg shadow-amber-950/40">
          <Crown className="w-3.5 h-3.5 fill-current text-amber-400" />
          <span>#1 Top Candidate</span>
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-slate-300/20 text-slate-200 border border-slate-400/40 font-bold text-xs">
          <span>#2 Runner-Up</span>
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-800/20 text-amber-400 border border-amber-700/40 font-bold text-xs">
          <span>#3 Candidate</span>
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full bg-studio-800 text-studio-400 font-mono text-xs">
        #{rank}
      </span>
    );
  };

  const getShotTypePill = (shotType: ShotType) => {
    const formatted = shotType.replace('_', ' ').toUpperCase();
    return (
      <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded bg-brand-950 text-brand-300 border border-brand-800/60">
        {formatted}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Dashboard Top Header & Filter Controls */}
      <div className="bg-studio-900 border border-studio-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-brand-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Clip Intelligence & Candidate Ranking
              </h3>
            </div>
            <p className="text-xs text-studio-400 mt-0.5">
              Deterministic scoring based on OpenCV technical clarity, local AI prominence, and marketing suitability.
            </p>
          </div>

          {/* Sort Controls */}
          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-1.5 text-studio-400">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort by:</span>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="px-3 py-1.5 bg-studio-950 border border-studio-800 rounded-lg text-studio-200 text-xs focus:outline-none focus:border-brand-500 transition-colors"
            >
              <option value="finalScore">Highest Final Score</option>
              <option value="productVisibilityScore">Product Visibility</option>
              <option value="luxurySuitability">Luxury Suitability</option>
              <option value="showcaseSuitability">Showcase Suitability</option>
              <option value="offerSuitability">Offer Suitability</option>
              <option value="technicalScore">Technical Quality</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ranked Candidate Clips Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {sorted.map((clip) => {
          const videoUrl = clip.mediaId ? `/api/media/${clip.mediaId}/stream` : '';
          return (
            <div
              key={clip.id}
              className="bg-studio-900 border border-studio-800 rounded-xl overflow-hidden shadow-xl hover:border-brand-500/50 transition-all flex flex-col justify-between"
            >
              {/* Card Header */}
              <div className="p-4 bg-studio-850 border-b border-studio-800/80 flex items-center justify-between">
                <div className="flex items-center space-x-2.5 truncate pr-2">
                  {getRankBadge(clip.rank)}
                  <span className="font-semibold text-xs text-white truncate" title={clip.media?.filename}>
                    {clip.media?.filename || `Video Clip ${clip.id.slice(0, 8)}`}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {getShotTypePill(clip.shotType)}
                  <div className="px-2.5 py-1 rounded-lg bg-brand-600/20 text-brand-300 border border-brand-500/40 font-mono font-bold text-xs">
                    {clip.finalScore} / 100
                  </div>
                </div>
              </div>

              {/* Media Video Preview & Main Metrics */}
              <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-4">
                {/* Left: Video Player */}
                <div className="md:col-span-2 aspect-video bg-black rounded-lg overflow-hidden border border-studio-800 relative group">
                  <video
                    src={videoUrl}
                    controls
                    preload="metadata"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Right: Technical & Visual Metrics Breakdown */}
                <div className="md:col-span-3 space-y-3 text-xs">
                  {/* Visual Reasoning Note */}
                  {clip.reason && (
                    <div className="p-2.5 rounded-lg bg-studio-950 border border-studio-800/80 text-[11px] text-studio-300 italic">
                      "{clip.reason}"
                    </div>
                  )}

                  {/* Suitability Bars */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-studio-400 flex items-center space-x-1">
                        <Sparkles className="w-3 h-3 text-brand-400" />
                        <span>Showcase Suitability</span>
                      </span>
                      <span className="font-mono font-semibold text-white">
                        {clip.showcaseSuitability}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-studio-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full"
                        style={{ width: `${clip.showcaseSuitability}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-studio-400 flex items-center space-x-1">
                        <Crown className="w-3 h-3 text-amber-400" />
                        <span>Luxury Suitability</span>
                      </span>
                      <span className="font-mono font-semibold text-white">
                        {clip.luxurySuitability}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-studio-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${clip.luxurySuitability}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-studio-400 flex items-center space-x-1">
                        <Tag className="w-3 h-3 text-emerald-400" />
                        <span>Offer Suitability</span>
                      </span>
                      <span className="font-mono font-semibold text-white">
                        {clip.offerSuitability}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-studio-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${clip.offerSuitability}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Technical Inspection Footer Grid */}
              <div className="px-4 py-3 bg-studio-950 border-t border-studio-800 grid grid-cols-4 gap-2 text-[10px] font-mono text-center">
                <div className="p-1.5 rounded bg-studio-900 border border-studio-800">
                  <span className="text-studio-500 block text-[9px] uppercase">Sharpness</span>
                  <span className="font-bold text-studio-200">{clip.sharpness}</span>
                </div>
                <div className="p-1.5 rounded bg-studio-900 border border-studio-800">
                  <span className="text-studio-500 block text-[9px] uppercase">Brightness</span>
                  <span className="font-bold text-studio-200">{clip.brightness}</span>
                </div>
                <div className="p-1.5 rounded bg-studio-900 border border-studio-800">
                  <span className="text-studio-500 block text-[9px] uppercase">Exposure</span>
                  <span className="font-bold text-studio-200">{clip.exposureScore}</span>
                </div>
                <div className="p-1.5 rounded bg-studio-900 border border-studio-800">
                  <span className="text-studio-500 block text-[9px] uppercase">Prominence</span>
                  <span className="font-bold text-brand-300">{clip.productProminenceScore}%</span>
                </div>
              </div>

              {/* Model Auditing Metadata Bar */}
              <div className="px-4 py-2 bg-studio-900/60 border-t border-studio-800/60 flex items-center justify-between text-[10px] text-studio-500 font-mono">
                <span className="flex items-center space-x-1">
                  <Monitor className="w-3 h-3 text-studio-400" />
                  <span>{clip.modelName} ({clip.modelVersion || 'v2'})</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-studio-800 text-emerald-400 font-semibold">
                  {clip.inferenceDevice} ACCELERATED
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
