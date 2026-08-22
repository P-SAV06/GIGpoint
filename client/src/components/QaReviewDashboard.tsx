import React, { useState, useEffect } from 'react';
import {
  Product,
  QaRun,
  HumanReview,
  ProductPublishStatusResponse,
  RejectionCategory,
  api,
} from '../api/client';
import {
  ShieldCheck,
  ShieldAlert,
  AlertOctagon,
  CheckCircle,
  XCircle,
  RefreshCw,
  Play,
  Image as ImageIcon,
  FileText,
  Layers,
  Tag,
  Video as VideoIcon,
  Check,
  X,
  AlertTriangle,
  Loader2,
  Lock,
  Sparkles,
  Eye,
} from 'lucide-react';

interface QaReviewDashboardProps {
  product: Product;
  onRefresh: () => void;
}

export const QaReviewDashboard: React.FC<QaReviewDashboardProps> = ({
  product,
  onRefresh,
}) => {
  const [loading, setLoading] = useState(false);
  const [isRunningQa, setIsRunningQa] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<ProductPublishStatusResponse | null>(null);
  const [qaRuns, setQaRuns] = useState<QaRun[]>([]);
  const [reviews, setReviews] = useState<HumanReview[]>([]);

  // Rejection Modal State
  const [rejectingAsset, setRejectingAsset] = useState<{
    assetId: string;
    assetType: string;
    name: string;
  } | null>(null);
  const [rejectionCategory, setRejectionCategory] = useState<RejectionCategory>('PRICE_MISMATCH');
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');

  const loadQaData = async () => {
    try {
      setLoading(true);
      const res = await api.getQaResults(product.id);
      setReadiness(res.data.readiness);
      setQaRuns(res.data.qaRuns);
      setReviews(res.data.reviews);
    } catch (err) {
      console.error('Failed to load QA data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQaData();
  }, [product.id]);

  const handleRunFullQa = async () => {
    try {
      setIsRunningQa(true);
      await api.runFullQa(product.id);
      await loadQaData();
      onRefresh();
    } catch (err: any) {
      alert(`QA Run Error: ${err.message}`);
    } finally {
      setIsRunningQa(false);
    }
  };

  const handleApprove = async (assetId: string, assetType: string) => {
    try {
      setActionLoadingId(assetId);
      await api.approveAsset(product.id, assetId, assetType, 'Lead Reviewer', 'Approved after visual & factual verification');
      await loadQaData();
      onRefresh();
    } catch (err: any) {
      alert(`Approval Blocked: ${err.message}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingAsset) return;
    try {
      setActionLoadingId(rejectingAsset.assetId);
      await api.rejectAsset(
        product.id,
        rejectingAsset.assetId,
        rejectingAsset.assetType,
        rejectionReason || 'Rejected by reviewer',
        rejectionCategory,
        reviewerNotes,
        'Lead Reviewer'
      );
      setRejectingAsset(null);
      setRejectionReason('');
      setReviewerNotes('');
      await loadQaData();
      onRefresh();
    } catch (err: any) {
      alert(`Rejection Failed: ${err.message}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRegenerate = async (assetId: string, assetType: string) => {
    try {
      setActionLoadingId(assetId);
      await api.regenerateQaAsset(product.id, assetId, assetType);
      await loadQaData();
      onRefresh();
    } catch (err: any) {
      alert(`Regeneration Failed: ${err.message}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const isPublishReady = readiness?.publishReady;
  const summary = readiness?.summary;
  const evaluations = readiness?.assetEvaluations || [];

  return (
    <div className="space-y-6">
      {/* Top Publish-Ready Gate Banner */}
      <div
        className={`border rounded-2xl p-6 shadow-2xl transition-all ${
          isPublishReady
            ? 'bg-gradient-to-r from-emerald-950/80 via-studio-900 to-emerald-950/80 border-emerald-500/80 shadow-emerald-950/40'
            : summary?.criticalFailuresCount && summary.criticalFailuresCount > 0
            ? 'bg-gradient-to-r from-red-950/80 via-studio-900 to-red-950/80 border-red-500/80 shadow-red-950/40'
            : 'bg-gradient-to-r from-amber-950/40 via-studio-900 to-amber-950/40 border-amber-500/50 shadow-amber-950/30'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start space-x-4">
            <div
              className={`p-3.5 rounded-2xl border ${
                isPublishReady
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : summary?.criticalFailuresCount && summary.criticalFailuresCount > 0
                  ? 'bg-red-500/20 text-red-400 border-red-500/40'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              }`}
            >
              {isPublishReady ? (
                <ShieldCheck className="w-8 h-8" />
              ) : summary?.criticalFailuresCount && summary.criticalFailuresCount > 0 ? (
                <AlertOctagon className="w-8 h-8" />
              ) : (
                <ShieldAlert className="w-8 h-8" />
              )}
            </div>

            <div>
              <div className="flex items-center space-x-3">
                <h3 className="text-lg font-black tracking-wider uppercase text-white">
                  {isPublishReady
                    ? 'PUBLISH-READY GATE: PASSED'
                    : 'PUBLISH-READY GATE: REVIEW REQUIRED'}
                </h3>
                <span
                  className={`text-[11px] px-3 py-1 rounded-full font-mono font-extrabold border ${
                    isPublishReady
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                      : summary?.criticalFailuresCount && summary.criticalFailuresCount > 0
                      ? 'bg-red-500/20 text-red-300 border-red-500/50'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  }`}
                >
                  {readiness?.status || 'PENDING'}
                </span>
              </div>

              <p className="text-xs text-studio-300 mt-1 max-w-2xl">
                {isPublishReady
                  ? 'All marketing videos, static image posts, offer banners, carousels, and copy have successfully passed automated technical/OCR QA and received final human approval.'
                  : `Approval Status: ${summary?.approvedAssets || 0}/${summary?.totalRequiredAssets || 0} approved. ${
                      summary?.criticalFailuresCount
                        ? `Blocked by ${summary.criticalFailuresCount} critical failure(s).`
                        : 'Requires human inspection and sign-off.'
                    }`}
              </p>

              {/* Progress Counters */}
              {summary && (
                <div className="flex items-center gap-4 mt-3 text-xs font-mono">
                  <span className="flex items-center space-x-1.5 text-emerald-400">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{summary.approvedAssets} Approved</span>
                  </span>
                  <span className="flex items-center space-x-1.5 text-red-400">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{summary.rejectedAssets} Rejected</span>
                  </span>
                  <span className="flex items-center space-x-1.5 text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{summary.criticalFailuresCount} Critical Blockers</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3 flex-shrink-0">
            <button
              onClick={handleRunFullQa}
              disabled={isRunningQa}
              className={`flex items-center space-x-2 px-6 py-3.5 rounded-xl text-xs font-extrabold uppercase tracking-wider shadow-2xl transition-all ${
                isRunningQa
                  ? 'bg-studio-800 text-studio-500 cursor-not-allowed border border-studio-700/50'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-950/60 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {isRunningQa ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Executing OCR & QA Engine...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Run Full Automated QA</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Deliverable Review Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-studio-300 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <span>Deliverables for Quality Control & Human Sign-Off</span>
          </h4>
          <span className="text-[11px] text-studio-400 font-mono">
            {evaluations.length} Assets Registered
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {evaluations.map((item) => {
            const qa = item.qaRun;
            const review = item.latestReview;
            const isApproved = item.approved;
            const isRejected = review?.decision === 'REJECTED';
            const isVideo = item.assetType.includes('VIDEO');
            const isCopy = item.assetType === 'MARKETING_COPY';
            const isActionLoading = actionLoadingId === item.assetId;

            return (
              <div
                key={item.assetId}
                className={`bg-studio-900 border rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between transition-all ${
                  isApproved
                    ? 'border-emerald-500/50 hover:border-emerald-500'
                    : isRejected
                    ? 'border-red-500/60 hover:border-red-500'
                    : item.hasCriticalFailure
                    ? 'border-red-600/80 shadow-red-950/40'
                    : 'border-studio-800 hover:border-studio-700'
                }`}
              >
                {/* Card Header */}
                <div className="p-4 bg-studio-850 border-b border-studio-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {isVideo ? (
                      <VideoIcon className="w-4 h-4 text-brand-400" />
                    ) : isCopy ? (
                      <FileText className="w-4 h-4 text-blue-400" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-amber-400" />
                    )}
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      {item.assetType.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {qa && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold border ${
                          qa.status === 'PASS'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : qa.status === 'FAIL'
                            ? 'bg-red-500/20 text-red-300 border-red-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        QA: {qa.overallScore}/100
                      </span>
                    )}

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase ${
                        isApproved
                          ? 'bg-emerald-500 text-black font-extrabold'
                          : isRejected
                          ? 'bg-red-500 text-white font-extrabold'
                          : 'bg-studio-800 text-studio-400'
                      }`}
                    >
                      {isApproved ? 'APPROVED' : isRejected ? 'REJECTED' : 'PENDING'}
                    </span>
                  </div>
                </div>

                {/* Card Preview Body */}
                <div className="p-4 bg-studio-950 flex flex-col items-center justify-center min-h-[220px]">
                  {isVideo ? (
                    <div className="relative w-full max-w-[200px] aspect-[9/16] rounded-xl overflow-hidden shadow-2xl border border-studio-800 bg-black">
                      <video
                        src={`/api/generated-videos/${item.assetId}/stream`}
                        controls
                        className="w-full h-full object-cover"
                        preload="metadata"
                      />
                    </div>
                  ) : isCopy ? (
                    <div className="w-full text-left bg-studio-900/90 p-3.5 rounded-xl border border-studio-800/80 space-y-2 text-[11px] font-mono text-studio-300">
                      <div className="text-amber-400 font-bold text-xs uppercase">
                        Grounded Social Copy
                      </div>
                      <p className="line-clamp-4 text-studio-200">
                        {product.description || product.productName}
                      </p>
                      <div className="flex items-center space-x-2 text-[10px] text-emerald-400 pt-1">
                        <Check className="w-3 h-3" />
                        <span>Price: ₹{product.price.toLocaleString()} ({product.offer || 'Promo'})</span>
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-full max-w-[220px] aspect-square rounded-xl overflow-hidden shadow-2xl border border-studio-800 bg-black">
                      <img
                        src={`/api/generated-assets/${item.assetId}/stream`}
                        alt={item.assetType}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* QA Details & Issues Drawer */}
                <div className="p-4 bg-studio-900 border-t border-studio-800 space-y-2 text-xs">
                  {/* Critical Failures Alert */}
                  {qa?.criticalFailures && qa.criticalFailures.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-red-950/90 border border-red-700 text-red-200 space-y-1">
                      <div className="flex items-center space-x-1.5 font-bold text-[11px] uppercase tracking-wider text-red-300">
                        <AlertOctagon className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                        <span>Critical Blocker</span>
                      </div>
                      {qa.criticalFailures.map((cf, i) => (
                        <div key={i} className="text-[10px] pl-5 leading-tight font-mono">
                          • {cf}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* OCR Match Badges */}
                  {qa?.ocrResult && qa.ocrResult.detectedText.length > 0 && (
                    <div className="flex flex-wrap gap-1 items-center pt-1">
                      <span className="text-[10px] font-mono text-studio-400">OCR:</span>
                      {qa.ocrResult.matchedPrice && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                          ✓ Price Verified
                        </span>
                      )}
                      {qa.ocrResult.matchedOffer && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                          ✓ Offer Verified
                        </span>
                      )}
                      {qa.ocrResult.matchedProductName && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                          ✓ Title Matched
                        </span>
                      )}
                    </div>
                  )}

                  {/* Rejection Details if rejected */}
                  {isRejected && review?.rejectionReason && (
                    <div className="p-2 rounded bg-red-950/40 border border-red-800/60 text-red-300 text-[10px] font-mono">
                      <span className="font-bold text-red-200">Rejection Reason:</span>{' '}
                      {review.rejectionReason} ({review.rejectionCategory})
                    </div>
                  )}
                </div>

                {/* Card Action Controls (Approve / Reject / Regenerate) */}
                <div className="p-4 bg-studio-850 border-t border-studio-800 flex items-center gap-2">
                  <button
                    onClick={() => handleApprove(item.assetId, item.assetType)}
                    disabled={isActionLoading || isApproved || item.hasCriticalFailure}
                    className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wider flex items-center justify-center space-x-1 transition-all ${
                      isApproved
                        ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-600/50 cursor-default'
                        : item.hasCriticalFailure
                        ? 'bg-studio-800 text-studio-600 border border-studio-700 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg active:scale-[0.98]'
                    }`}
                    title={
                      item.hasCriticalFailure
                        ? 'Cannot approve: Critical failure must be resolved first'
                        : 'Approve asset for publish readiness'
                    }
                  >
                    {isActionLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{isApproved ? 'Approved' : 'Approve'}</span>
                  </button>

                  <button
                    onClick={() =>
                      setRejectingAsset({
                        assetId: item.assetId,
                        assetType: item.assetType,
                        name: item.assetType.replace(/_/g, ' '),
                      })
                    }
                    disabled={isActionLoading}
                    className="py-2 px-3 rounded-lg text-xs font-extrabold uppercase tracking-wider bg-red-600/80 hover:bg-red-500 text-white border border-red-500/60 shadow-md active:scale-[0.98] flex items-center space-x-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>

                  <button
                    onClick={() => handleRegenerate(item.assetId, item.assetType)}
                    disabled={isActionLoading}
                    className="p-2 rounded-lg bg-studio-800 hover:bg-studio-700 text-studio-300 border border-studio-700 shadow-md active:scale-[0.98]"
                    title="Regenerate asset"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Structured Rejection Modal */}
      {rejectingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="max-w-md w-full bg-studio-900 border border-red-600/80 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-studio-800 pb-3">
              <div className="flex items-center space-x-2 text-red-400">
                <AlertOctagon className="w-5 h-5" />
                <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
                  Reject Deliverable: {rejectingAsset.name}
                </h4>
              </div>
              <button
                onClick={() => setRejectingAsset(null)}
                className="text-studio-500 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-studio-400 font-bold uppercase tracking-wider mb-1">
                  Rejection Category
                </label>
                <select
                  value={rejectionCategory}
                  onChange={(e) => setRejectionCategory(e.target.value as RejectionCategory)}
                  className="w-full bg-studio-950 border border-studio-800 rounded-lg p-2.5 text-white font-mono text-xs focus:border-red-500"
                >
                  <option value="PRICE_MISMATCH">Price Mismatch</option>
                  <option value="UNSUPPORTED_CLAIM">Unsupported Factual Claim</option>
                  <option value="VISUAL_DEFECT">Visual Quality Defect / Blur</option>
                  <option value="BAD_CROP">Bad Crop / Safe Zone Violation</option>
                  <option value="UNREADABLE_TEXT">Unreadable Text / OCR Failure</option>
                  <option value="BRAND_ISSUE">Brand Palette Non-Compliance</option>
                  <option value="OTHER">Other Review Reason</option>
                </select>
              </div>

              <div>
                <label className="block text-studio-400 font-bold uppercase tracking-wider mb-1">
                  Rejection Reason / Specific Feedback
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Price tag misaligned or offer text unreadable"
                  className="w-full bg-studio-950 border border-studio-800 rounded-lg p-2.5 text-white text-xs focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-studio-400 font-bold uppercase tracking-wider mb-1">
                  Reviewer Notes (Optional)
                </label>
                <textarea
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  placeholder="Additional context for regeneration..."
                  rows={2}
                  className="w-full bg-studio-950 border border-studio-800 rounded-lg p-2 text-white text-xs focus:border-red-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2 border-t border-studio-800">
              <button
                onClick={() => setRejectingAsset(null)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-studio-800 hover:bg-studio-700 text-studio-300"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmReject}
                className="px-5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-950/60"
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
