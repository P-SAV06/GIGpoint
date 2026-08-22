import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { supabaseService } from './supabase';
import { storageService } from './storage';
import { factCheckService } from './factCheckService';
import {
  Product,
  QaRun,
  QaAssetType,
  GeneratedMarketingAsset,
  VideoGeneration,
  MarketingCopy,
} from '../types';

const execFileAsync = promisify(execFile);

export class QaService {
  private getPythonPath(): string {
    const candidatePythons = [
      'C:\\Program Files\\Python311\\python.exe',
      path.resolve(process.cwd(), '.venv/Scripts/python.exe'),
      'python',
    ];
    for (const py of candidatePythons) {
      if (fs.existsSync(py) || py === 'python') return py;
    }
    return 'python';
  }

  /**
   * Runs the Python multi-modal QA engine on a visual file (image or video).
   */
  private async runPythonQaEngine(
    mode: 'IMAGE' | 'VIDEO',
    absFilePath: string,
    payload: Record<string, any>
  ): Promise<any> {
    const pythonBin = this.getPythonPath();
    const scriptPath = path.resolve(__dirname, '../../python/qa_engine.py');

    try {
      const { stdout } = await execFileAsync(
        pythonBin,
        [scriptPath, mode, absFilePath, JSON.stringify(payload)],
        { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }
      );
      const trimmed = stdout.trim();
      const firstBrace = trimmed.indexOf('{');
      const lastBrace = trimmed.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace !== -1) {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      }
      return JSON.parse(trimmed);
    } catch (err: any) {
      console.error('[QaService] Python QA engine error:', err);
      return {
        status: 'FAIL',
        overallScore: 20.0,
        componentScores: {
          technicalQuality: 20,
          contentAccuracy: 50,
          ocrAccuracy: 0,
          visualQuality: 20,
          brandCompliance: 50,
        },
        ocrResult: { detectedText: [], matchedProductName: false, matchedPrice: false, matchedOffer: false, matchedCta: false, confidence: 0, status: 'OCR_FAIL' },
        factCheckResult: { verifiedClaims: [], unsupportedClaims: ['QA_ENGINE_EXECUTION_ERROR'], status: 'FAIL' },
        technicalChecks: { fileExists: fs.existsSync(absFilePath), canDecode: false, validDimensions: false },
        visualChecks: { blurScore: 0, cropScore: 0, safeZoneCompliance: false, defectsDetected: ['EXECUTION_ERROR'] },
        brandChecks: { colorCompliance: false, logoPresent: false, typographyValid: false },
        criticalFailures: [`QA_ENGINE_ERROR: ${err.message}`],
        warnings: [],
      };
    }
  }

  /**
   * Evaluates all generated deliverables (3 videos, 5 images, and copy) for a product.
   */
  public async runFullProductQa(productId: string): Promise<QaRun[]> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    const qaRuns: QaRun[] = [];

    const basePayload = {
      productName: product.productName,
      category: product.category,
      price: product.price,
      offer: product.offer,
      description: product.description,
    };

    // 1. Evaluate Phase 4 Static Images SEQUENTIALLY
    // NOTE: Each Python QA call loads PyTorch + EasyOCR (~500MB). Running 5+ concurrent
    // processes causes Windows STATUS_STACK_BUFFER_OVERRUN (exit code 0xC0000409) on
    // constrained hardware. Sequential execution prevents resource exhaustion.
    const staticAssets = await supabaseService.getGeneratedAssetsByProductId(productId);
    for (const asset of staticAssets) {
      const absPath = storageService.resolveSafePath(asset.storagePath);
      let assetTypeKey: QaAssetType = 'PRODUCT_POST';

      if (asset.assetType === 'OFFER_BANNER') assetTypeKey = 'OFFER_BANNER';
      else if (asset.assetType === 'CAROUSEL_SLIDE') assetTypeKey = 'CAROUSEL_SLIDE';

      const qaEngineResult = await this.runPythonQaEngine('IMAGE', absPath, {
        ...basePayload,
        assetType: asset.assetType,
        slideNumber: asset.carouselSlideNumber,
      });

      const qaRun = await supabaseService.saveQaRun({
        productId: product.id,
        assetId: asset.id,
        assetType: assetTypeKey,
        version: 1,
        status: qaEngineResult.status,
        overallScore: qaEngineResult.overallScore,
        componentScores: qaEngineResult.componentScores,
        ocrResult: qaEngineResult.ocrResult,
        factCheckResult: qaEngineResult.factCheckResult,
        technicalChecks: qaEngineResult.technicalChecks,
        visualChecks: qaEngineResult.visualChecks,
        brandChecks: qaEngineResult.brandChecks,
        criticalFailures: qaEngineResult.criticalFailures,
        warnings: qaEngineResult.warnings,
      });
      qaRuns.push(qaRun);
    }

    // 2. Evaluate Phase 3 Generated Videos SEQUENTIALLY (same resource constraint)
    const videos = await supabaseService.getVideoGenerationsByProductId(productId);
    const strategies = await supabaseService.getCreativeStrategiesByProductId(productId);
    const strategyMap = new Map(strategies.map((s) => [s.id, s]));

    for (const video of videos) {
      const absPath = storageService.resolveSafePath(video.outputStoragePath);
      const strat = strategyMap.get(video.strategyId);
      const stratType = strat?.strategyType || 'SHOWCASE';

      let assetTypeKey: QaAssetType = 'SHOWCASE_VIDEO';
      if (stratType === 'LUXURY') assetTypeKey = 'LUXURY_VIDEO';
      if (stratType === 'OFFER') assetTypeKey = 'OFFER_VIDEO';

      const qaEngineResult = await this.runPythonQaEngine('VIDEO', absPath, {
        ...basePayload,
        assetType: assetTypeKey,
        strategyType: stratType,
      });

      const qaRun = await supabaseService.saveQaRun({
        productId: product.id,
        assetId: video.id,
        assetType: assetTypeKey,
        version: video.version,
        status: qaEngineResult.status,
        overallScore: qaEngineResult.overallScore,
        componentScores: qaEngineResult.componentScores,
        ocrResult: qaEngineResult.ocrResult,
        factCheckResult: qaEngineResult.factCheckResult,
        technicalChecks: qaEngineResult.technicalChecks,
        visualChecks: qaEngineResult.visualChecks,
        brandChecks: qaEngineResult.brandChecks,
        criticalFailures: qaEngineResult.criticalFailures,
        warnings: qaEngineResult.warnings,
      });
      qaRuns.push(qaRun);
    }

    // 3. Evaluate Phase 4 Marketing Copy & Captions
    const copy = await supabaseService.getMarketingCopyByProductId(productId);
    if (copy) {
      const factEval = await factCheckService.verifyCopyClaims(product, copy);

      const componentScores = {
        technicalQuality: 100,
        contentAccuracy: factEval.contentAccuracyScore,
        ocrAccuracy: 100,
        visualQuality: 100,
        brandCompliance: 95,
      };

      const overallScore = roundScore(
        componentScores.technicalQuality * 0.25 +
        componentScores.contentAccuracy * 0.30 +
        componentScores.ocrAccuracy * 0.20 +
        componentScores.visualQuality * 0.15 +
        componentScores.brandCompliance * 0.10
      );

      const status = factEval.criticalFailures.length > 0
        ? 'FAIL'
        : (overallScore >= 85.0 && factEval.warnings.length === 0 ? 'PASS' : 'NEEDS_REVIEW');

      const qaRun = await supabaseService.saveQaRun({
        productId: product.id,
        assetId: copy.id,
        assetType: 'MARKETING_COPY',
        version: 1,
        status,
        overallScore,
        componentScores,
        ocrResult: { detectedText: [], matchedProductName: true, matchedPrice: true, matchedOffer: true, matchedCta: true, confidence: 100, status: 'OCR_PASS' },
        factCheckResult: factEval.result,
        technicalChecks: { fileExists: true, canDecode: true, validDimensions: true },
        visualChecks: { blurScore: 100, cropScore: 100, safeZoneCompliance: true, defectsDetected: [] },
        brandChecks: { colorCompliance: true, logoPresent: true, typographyValid: true },
        criticalFailures: factEval.criticalFailures,
        warnings: factEval.warnings,
      });

      qaRuns.push(qaRun);
    }

    return qaRuns;
  }

  /**
   * Evaluates QA on a single asset.
   */
  public async runSingleAssetQa(productId: string, assetId: string, assetType: QaAssetType): Promise<QaRun> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    const basePayload = {
      productName: product.productName,
      category: product.category,
      price: product.price,
      offer: product.offer,
      description: product.description,
      assetType,
    };

    if (assetType.includes('VIDEO')) {
      const video = await supabaseService.getVideoGenerationById(assetId);
      if (!video) throw new Error(`ASSET_NOT_FOUND: Video generation ${assetId} not found`);
      const absPath = storageService.resolveSafePath(video.outputStoragePath);

      const qaEngineResult = await this.runPythonQaEngine('VIDEO', absPath, basePayload);
      return await supabaseService.saveQaRun({
        productId: product.id,
        assetId: video.id,
        assetType,
        version: video.version,
        status: qaEngineResult.status,
        overallScore: qaEngineResult.overallScore,
        componentScores: qaEngineResult.componentScores,
        ocrResult: qaEngineResult.ocrResult,
        factCheckResult: qaEngineResult.factCheckResult,
        technicalChecks: qaEngineResult.technicalChecks,
        visualChecks: qaEngineResult.visualChecks,
        brandChecks: qaEngineResult.brandChecks,
        criticalFailures: qaEngineResult.criticalFailures,
        warnings: qaEngineResult.warnings,
      });
    } else if (assetType === 'MARKETING_COPY') {
      const copy = await supabaseService.getMarketingCopyByProductId(productId);
      if (!copy) throw new Error(`ASSET_NOT_FOUND: Marketing copy for product ${productId} not found`);

      const factEval = await factCheckService.verifyCopyClaims(product, copy);
      const componentScores = {
        technicalQuality: 100,
        contentAccuracy: factEval.contentAccuracyScore,
        ocrAccuracy: 100,
        visualQuality: 100,
        brandCompliance: 95,
      };

      const overallScore = roundScore(
        componentScores.technicalQuality * 0.25 +
        componentScores.contentAccuracy * 0.30 +
        componentScores.ocrAccuracy * 0.20 +
        componentScores.visualQuality * 0.15 +
        componentScores.brandCompliance * 0.10
      );

      const status = factEval.criticalFailures.length > 0
        ? 'FAIL'
        : (overallScore >= 85.0 && factEval.warnings.length === 0 ? 'PASS' : 'NEEDS_REVIEW');

      return await supabaseService.saveQaRun({
        productId: product.id,
        assetId: copy.id,
        assetType: 'MARKETING_COPY',
        version: 1,
        status,
        overallScore,
        componentScores,
        ocrResult: { detectedText: [], matchedProductName: true, matchedPrice: true, matchedOffer: true, matchedCta: true, confidence: 100, status: 'OCR_PASS' },
        factCheckResult: factEval.result,
        technicalChecks: { fileExists: true, canDecode: true, validDimensions: true },
        visualChecks: { blurScore: 100, cropScore: 100, safeZoneCompliance: true, defectsDetected: [] },
        brandChecks: { colorCompliance: true, logoPresent: true, typographyValid: true },
        criticalFailures: factEval.criticalFailures,
        warnings: factEval.warnings,
      });
    } else {
      const asset = await supabaseService.getGeneratedAssetById(assetId);
      if (!asset) throw new Error(`ASSET_NOT_FOUND: Generated asset ${assetId} not found`);
      const absPath = storageService.resolveSafePath(asset.storagePath);

      const qaEngineResult = await this.runPythonQaEngine('IMAGE', absPath, basePayload);
      return await supabaseService.saveQaRun({
        productId: product.id,
        assetId: asset.id,
        assetType,
        version: 1,
        status: qaEngineResult.status,
        overallScore: qaEngineResult.overallScore,
        componentScores: qaEngineResult.componentScores,
        ocrResult: qaEngineResult.ocrResult,
        factCheckResult: qaEngineResult.factCheckResult,
        technicalChecks: qaEngineResult.technicalChecks,
        visualChecks: qaEngineResult.visualChecks,
        brandChecks: qaEngineResult.brandChecks,
        criticalFailures: qaEngineResult.criticalFailures,
        warnings: qaEngineResult.warnings,
      });
    }
  }
}

function roundScore(val: number): number {
  return Math.round(val * 10) / 10;
}

export const qaService = new QaService();
