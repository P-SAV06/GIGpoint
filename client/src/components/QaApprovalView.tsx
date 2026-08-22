import React, { useState, useEffect } from 'react';
import {
  Product,
  ProductPublishStatusResponse,
  QaRun,
  HumanReview,
  api,
  RejectionCategory,
  QaAssetType,
} from '../api/client';
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RefreshCw,
  Award,
  Layers,
  FileCheck,
  Sparkles,
  ArrowRight,
  Eye,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import { AppView } from './Sidebar';

interface QaApprovalViewProps {
  product: Product;
  onRefreshProduct: () => void;
  onNavigate: (view: AppView) => void;
}

export const QaApprovalView: React.FC<QaApprovalViewProps> = ({
  product,
  onRefreshProduct,
  onNavigate,
}) => {
  const [readiness, setReadiness] = useState<ProductPublishStatusResponse | null>(null);
  const [qaRuns, setQaRuns] = useState<QaRun[]>([]);
  const [reviews, setReviews] = useState<HumanReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [runningFullQa, setRunningFullQa] = useState(false);
  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);

  // Review Modal State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectingAsset, setRejectingAsset] = useState<{ id: string; type: string } | null>(null);
  const [rejectionCategory, setRejectionCategory] = useState<RejectionCategory>('PRICE_MISMATCH');
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [processingActionId, setProcessingActionId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getQaResults(product.id);
      if (res.success && res.data) {
        setReadiness(res.data.readiness);
        setQaRuns(res.data.qaRuns);
        setReviews(res.data.reviews);
        if (res.data.readiness.assetEvaluations.length > 0 && !activeAssetId) {
          setActiveAssetId(res.data.readiness.assetEvaluations[0].assetId);
        }
      }
    } catch (err) {
      console.error('Failed to load QA results:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [product.id]);

  const handleRunFullQa = async () => {
    try {
      setRunningFullQa(true);
      setActionMessage(null);
      await api.runFullQa(product.id);
      setActionMessage({ type: 'success', text: 'Full multi-modal QA suite completed successfully!' });
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'QA run failed' });
    } finally {
      setRunningFullQa(false);
    }
  };

  const handleApprove = async (assetId: string, assetType: string) => {
    try {
      setProcessingActionId(assetId);
      setActionMessage(null);
      await api.approveAsset(product.id, assetId, assetType, 'Human Quality Reviewer', 'Asset approved');
      setActionMessage({ type: 'success', text: `Approved ${assetType.replace(/_/g, ' ')}!` });
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Approval blocked' });
    } finally {
      setProcessingActionId(null);
    }
  };

  const handleOpenRejectModal = (assetId: string, assetType: string) => {
    setRejectingAsset({ id: assetId, type: assetType });
    setRejectionReason('');
    setReviewerNotes('');
    setIsRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectingAsset) return;
    try {
      setProcessingActionId(rejectingAsset.id);
      setActionMessage(null);
      await api.rejectAsset(
        product.id,
        rejectingAsset.id,
        rejectingAsset.type,
        rejectionReason || 'Visual or factual mismatch',
        rejectionCategory,
        reviewerNotes,
        'Human Quality Reviewer'
      );
      setActionMessage({ type: 'success', text: `Rejected ${rejectingAsset.type.replace(/_/g, ' ')}. Ready for targeted regeneration.` });
      setIsRejectModalOpen(false);
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Rejection failed' });
    } finally {
      setProcessingActionId(null);
    }
  };

  const handleRegenerate = async (assetId: string, assetType: string) => {
    try {
      setProcessingActionId(assetId);
      setActionMessage(null);
      await api.regenerateQaAsset(product.id, assetId, assetType);
      setActionMessage({ type: 'success', text: `Regenerated ${assetType.replace(/_/g, ' ')} and re-verified in QA!` });
      await loadData();
      onRefreshProduct();
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Regeneration failed' });
    } finally {
      setProcessingActionId(null);
    }
  };

  const activeEvaluation = readiness?.assetEvaluations.find((e) => e.assetId === activeAssetId);

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-[#FAF9F6] space-y-8">
      {/* Header & QA Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-extrabold text-[#172033] tracking-tight">
              QA & Human Approval Gate
            </h2>
            <span
              className={`badge-pill text-xs ${
                product.status === 'PUBLISH_READY' ? 'badge-success' : 'badge-warning'
              }`}
            >
              Status: {product.status}
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Automated GPU OCR inspection, fact verification, and human governance before publishing.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {actionMessage && (
            <div
              className={`badge-pill text-xs py-1 px-3 ${
                actionMessage.type === 'success' ? 'badge-success' : 'badge-error'
              }`}
            >
              {actionMessage.text}
            </div>
          )}

          <button
            onClick={handleRunFullQa}
            disabled={runningFullQa}
            className="btn-primary text-xs py-2.5 px-4 flex items-center space-x-2 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            <span>{runningFullQa ? 'Running QA & OCR...' : 'Run Full QA Inspection'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="studio-card p-5 pastel-card-blue flex flex-col justify-between space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            Publish Readiness
          </span>
          <div>
            <div className="text-2xl font-extrabold text-[#172033]">
              {readiness?.publishReady ? 'PUBLISH READY' : 'IN REVIEW'}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              {readiness?.summary.approvedAssets || 0} of {readiness?.summary.totalRequiredAssets || 0} deliverables approved
            </p>
          </div>
        </div>

        <div className="studio-card p-5 pastel-card-mint flex flex-col justify-between space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            Approved Deliverables
          </span>
          <div>
            <div className="text-2xl font-extrabold text-[#16A34A]">
              {readiness?.summary.approvedAssets || 0}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5 font-medium">Passed QA & Human Review</p>
          </div>
        </div>

        <div className="studio-card p-5 pastel-card-rose flex flex-col justify-between space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
            Critical Failures
          </span>
          <div>
            <div className="text-2xl font-extrabold text-[#DC2626]">
              {readiness?.summary.criticalFailuresCount || 0}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">Blocks Publish_Ready status</p>
          </div>
        </div>

        <div className="studio-card p-5 pastel-card-amber flex flex-col justify-between space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
            Local OCR Engine
          </span>
          <div>
            <div className="text-xl font-extrabold text-[#172033]">EasyOCR CUDA</div>
            <p className="text-xs text-[#64748B] mt-0.5 font-mono">0.21s Latency • Price Check</p>
          </div>
        </div>
      </div>

      {/* Main Review Interface */}
      {loading ? (
        <div className="studio-card p-12 text-center text-xs text-[#64748B]">
          Loading QA and review states...
        </div>
      ) : !readiness || readiness.assetEvaluations.length === 0 ? (
        <div className="studio-card p-12 text-center text-xs space-y-3">
          <ShieldCheck className="w-10 h-10 text-[#CBD5E1] mx-auto" />
          <p className="font-bold text-sm text-[#172033]">No QA Evaluations Recorded</p>
          <p className="text-[#64748B] max-w-sm mx-auto">
            Render your marketing videos and static assets in the Creative Studio, then run QA inspection.
          </p>
          <button onClick={handleRunFullQa} className="btn-primary text-xs py-2 px-4 mx-auto">
            Run Full QA Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Column 1 & 2: Asset Evaluations Table */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-base font-extrabold text-[#172033]">
              Deliverable Inspection Queue ({readiness.assetEvaluations.length})
            </h3>

            <div className="space-y-3">
              {readiness.assetEvaluations.map((evalItem) => {
                const isSelected = activeAssetId === evalItem.assetId;
                const hasCritical = evalItem.hasCriticalFailure;
                const isApproved = evalItem.approved;
                const qa = evalItem.qaRun;

                return (
                  <div
                    key={evalItem.assetId}
                    onClick={() => setActiveAssetId(evalItem.assetId)}
                    className={`studio-card p-4 flex items-center justify-between cursor-pointer transition-all ${
                      isSelected ? 'border-[#2563EB] ring-2 ring-[#C7DBF7]/60 bg-white' : 'hover:border-[#C7DBF7]'
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center font-bold text-xs text-[#64748B]">
                        {qa?.overallScore ? `${Math.round(Number(qa.overallScore))}` : '--'}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-[#172033]">
                            {evalItem.assetType.replace(/_/g, ' ')}
                          </h4>
                          <span className="text-[10px] font-bold text-[#64748B] px-1.5 py-0.5 rounded bg-[#F1F5F9]">
                            v{evalItem.version}
                          </span>
                        </div>
                        <div className="flex items-center space-x-3 text-xs text-[#64748B] mt-0.5">
                          <span>
                            {qa?.ocrResult?.matchedPrice ? '✅ Price Match' : '❌ Price Checked'}
                          </span>
                          <span>•</span>
                          <span>
                            {qa?.factCheckResult?.status === 'PASS' ? '✅ Fact Checked' : '⚠️ Claims Checked'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      {hasCritical ? (
                        <span className="badge-pill badge-error text-[11px]">Critical Failure</span>
                      ) : isApproved ? (
                        <span className="badge-pill badge-success text-[11px]">Approved</span>
                      ) : (
                        <span className="badge-pill badge-warning text-[11px]">Pending Review</span>
                      )}

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApprove(evalItem.assetId, evalItem.assetType);
                          }}
                          disabled={hasCritical || processingActionId === evalItem.assetId}
                          className="p-1.5 rounded-lg bg-[#DCFCE7] text-[#16A34A] hover:bg-[#BBF7D0] disabled:opacity-30 transition-colors"
                          title={hasCritical ? 'Approval blocked due to critical failures' : 'Approve asset'}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenRejectModal(evalItem.assetId, evalItem.assetType);
                          }}
                          disabled={processingActionId === evalItem.assetId}
                          className="p-1.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2] transition-colors"
                          title="Reject asset"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRegenerate(evalItem.assetId, evalItem.assetType);
                          }}
                          disabled={processingActionId === evalItem.assetId}
                          className="p-1.5 rounded-lg bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] transition-colors"
                          title="Regenerate single asset"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 3: Active Asset Deep QA Inspection Card */}
          <div>
            {activeEvaluation && activeEvaluation.qaRun ? (
              <div className="studio-card p-6 space-y-5 sticky top-24">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#172033]">
                      {activeEvaluation.assetType.replace(/_/g, ' ')}
                    </h3>
                    <p className="text-[11px] text-[#64748B]">Version {activeEvaluation.version}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-[#2563EB]">
                      {Number(activeEvaluation.qaRun.overallScore).toFixed(1)}
                    </span>
                    <span className="text-xs text-[#64748B]"> / 100</span>
                  </div>
                </div>

                {/* Critical Failure Alert Box */}
                {activeEvaluation.hasCriticalFailure && (
                  <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#DC2626] space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> Approval Blocked
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                      {activeEvaluation.qaRun.criticalFailures.map((cf, i) => (
                        <li key={i}>{cf}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 5 Component Scores */}
                <div className="space-y-2.5 text-xs">
                  <span className="text-[11px] font-bold text-[#475569] uppercase tracking-wider block">
                    Component Score Breakdown
                  </span>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Technical Quality (25%):</span>
                      <span className="font-bold text-[#172033]">
                        {activeEvaluation.qaRun.componentScores.technicalQuality}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Content Accuracy (25%):</span>
                      <span className="font-bold text-[#172033]">
                        {activeEvaluation.qaRun.componentScores.contentAccuracy}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">OCR Text Accuracy (20%):</span>
                      <span className="font-bold text-[#16A34A]">
                        {activeEvaluation.qaRun.componentScores.ocrAccuracy}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Visual Quality (15%):</span>
                      <span className="font-bold text-[#172033]">
                        {activeEvaluation.qaRun.componentScores.visualQuality}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Brand Compliance (15%):</span>
                      <span className="font-bold text-[#172033]">
                        {activeEvaluation.qaRun.componentScores.brandCompliance}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* OCR Detected Text Display */}
                {activeEvaluation.qaRun.ocrResult && (
                  <div className="space-y-2 pt-3 border-t border-[#E2E8F0] text-xs">
                    <span className="text-[11px] font-bold text-[#475569] uppercase tracking-wider block">
                      GPU OCR Detected Text
                    </span>
                    <div className="p-2.5 rounded-lg bg-[#FAF9F6] border border-[#E2E8F0] max-h-24 overflow-y-auto space-y-1">
                      {activeEvaluation.qaRun.ocrResult.detectedText.length > 0 ? (
                        activeEvaluation.qaRun.ocrResult.detectedText.map((txt, idx) => (
                          <div key={idx} className="font-mono text-[11px] text-[#172033]">
                            "{txt}"
                          </div>
                        ))
                      ) : (
                        <span className="text-[#94A3B8]">No text in visual frame</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Primary Actions */}
                <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                  <button
                    onClick={() => handleApprove(activeEvaluation.assetId, activeEvaluation.assetType)}
                    disabled={activeEvaluation.hasCriticalFailure || processingActionId === activeEvaluation.assetId}
                    className="w-full btn-primary text-xs py-2.5 flex items-center justify-center space-x-2"
                  >
                    <Check className="w-4 h-4 text-[#16A34A]" />
                    <span>Approve Deliverable</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleOpenRejectModal(activeEvaluation.assetId, activeEvaluation.assetType)}
                      className="btn-secondary text-xs py-2 flex items-center justify-center space-x-1"
                    >
                      <X className="w-3.5 h-3.5 text-[#DC2626]" />
                      <span>Reject</span>
                    </button>
                    <button
                      onClick={() => handleRegenerate(activeEvaluation.assetId, activeEvaluation.assetType)}
                      className="btn-secondary text-xs py-2 flex items-center justify-center space-x-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Regenerate</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="studio-card p-6 text-center text-xs text-[#64748B]">
                Select a deliverable to inspect QA checks.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Structured Rejection Modal */}
      {isRejectModalOpen && rejectingAsset && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="studio-card p-6 max-w-md w-full space-y-5 bg-white shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h3 className="text-base font-extrabold text-[#172033]">
                Reject {rejectingAsset.type.replace(/_/g, ' ')}
              </h3>
              <button
                onClick={() => setIsRejectModalOpen(false)}
                className="text-[#64748B] hover:text-[#172033]"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-[#172033] block mb-1">Rejection Category</label>
                <select
                  value={rejectionCategory}
                  onChange={(e) => setRejectionCategory(e.target.value as RejectionCategory)}
                  className="studio-input"
                >
                  <option value="PRICE_MISMATCH">Price Mismatch</option>
                  <option value="UNSUPPORTED_CLAIM">Unsupported / Hallucinated Claim</option>
                  <option value="VISUAL_DEFECT">Visual Artifact / Defect</option>
                  <option value="BAD_CROP">Bad Crop / Safe-Zone Violation</option>
                  <option value="UNREADABLE_TEXT">Unreadable Typography</option>
                  <option value="BRAND_ISSUE">Brand Palette Inconsistency</option>
                  <option value="OTHER">Other Reason</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-[#172033] block mb-1">Detailed Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Saree border was slightly clipped on mobile preview"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="studio-input"
                />
              </div>

              <div>
                <label className="font-bold text-[#172033] block mb-1">Notes for Regeneration (Optional)</label>
                <textarea
                  placeholder="Add specific instructions for targeted regeneration..."
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  className="studio-input h-20 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[#E2E8F0]">
              <button
                onClick={() => setIsRejectModalOpen(false)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="btn-primary bg-[#DC2626] hover:bg-[#B91C1C] text-xs py-2 px-4"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
