import React from 'react';
import { ProcessingJob } from '../api/client';
import {
  Clock,
  Film,
  Activity,
  Sparkles,
  Calculator,
  Award,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface ProcessingProgressStepperProps {
  job: ProcessingJob;
}

const STAGES = [
  { key: 'QUEUED', label: 'Queued', icon: Clock, progress: 5 },
  { key: 'EXTRACTING_FRAMES', label: 'Frame Extraction', icon: Film, progress: 15 },
  { key: 'TECHNICAL_ANALYSIS', label: 'OpenCV Technical', icon: Activity, progress: 40 },
  { key: 'AI_ANALYSIS', label: 'Local AI Vision', icon: Sparkles, progress: 75 },
  { key: 'SCORING', label: 'Clip Scoring', icon: Calculator, progress: 90 },
  { key: 'RANKING', label: 'Ranking', icon: Award, progress: 95 },
  { key: 'ANALYSIS_COMPLETE', label: 'Complete', icon: CheckCircle2, progress: 100 },
];

export const ProcessingProgressStepper: React.FC<ProcessingProgressStepperProps> = ({ job }) => {
  const currentStageIndex = STAGES.findIndex((s) => s.key === job.currentStage);
  const isFailed = job.status === 'FAILED';
  const isCompleted = job.status === 'COMPLETED' || job.currentStage === 'ANALYSIS_COMPLETE';

  return (
    <div className="p-5 rounded-xl bg-studio-900 border border-studio-800 shadow-xl space-y-4">
      {/* Header & Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          {isFailed ? (
            <AlertCircle className="w-5 h-5 text-red-400" />
          ) : isCompleted ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />
          )}

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {isFailed
                ? 'Processing Pipeline Failed'
                : isCompleted
                ? 'AI Clip Intelligence Analysis Complete'
                : 'Processing AI Pipeline'}
            </h4>
            <p className="text-[11px] text-studio-400">
              {isFailed
                ? job.errorMessage || 'An error occurred during analysis.'
                : isCompleted
                ? 'All video clips analyzed, scored with OpenCV + Local AI, and ranked.'
                : `Currently executing: ${job.currentStage} (${job.progress}%)`}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="font-mono text-xs font-bold text-brand-400">
            {job.progress}%
          </span>
          <span
            className={`text-[10px] px-2 py-0.5 rounded font-mono font-semibold uppercase ${
              isFailed
                ? 'bg-red-950 text-red-400 border border-red-800/60'
                : isCompleted
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                : 'bg-brand-950 text-brand-300 border border-brand-800/60 animate-pulse'
            }`}
          >
            {job.status}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-studio-950 rounded-full overflow-hidden border border-studio-800">
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            isFailed
              ? 'bg-red-500'
              : 'bg-gradient-to-r from-brand-600 via-brand-400 to-emerald-400'
          }`}
          style={{ width: `${Math.max(5, job.progress)}%` }}
        />
      </div>

      {/* Stage Steps */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isPassed = currentStageIndex > idx || isCompleted;
          const isCurrent = currentStageIndex === idx && !isCompleted && !isFailed;

          return (
            <div
              key={stage.key}
              className={`p-2 rounded-lg border text-center transition-all ${
                isPassed
                  ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-400'
                  : isCurrent
                  ? 'bg-brand-950/40 border-brand-500/80 text-brand-300 ring-1 ring-brand-500/30'
                  : 'bg-studio-950/40 border-studio-800/60 text-studio-500'
              }`}
            >
              <div className="flex items-center justify-center mb-1">
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isPassed
                      ? 'text-emerald-400'
                      : isCurrent
                      ? 'text-brand-400 animate-bounce'
                      : 'text-studio-600'
                  }`}
                />
              </div>
              <span className="text-[10px] font-medium block truncate">{stage.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
