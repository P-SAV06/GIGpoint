process.env.NODE_ENV = 'test';

import path from 'path';
import fs from 'fs';
import { supabaseService } from '../server/src/services/supabase';
import { storageService } from '../server/src/services/storage';
import { qaService } from '../server/src/services/qaService';
import { approvalService } from '../server/src/services/approvalService';
import { factCheckService } from '../server/src/services/factCheckService';
import { marketingAssetService } from '../server/src/services/marketingAssetService';
import { videoGenerationWorker } from '../server/src/worker/videoGenerationWorker';

async function runManualVerification() {
  console.log('\n======================================================================');
  console.log('  KALADHAR AI CONTENTFLOW — PHASE 5 END-TO-END VERIFICATION');
  console.log('  Product: Banarasi Silk Saree (Pure Handloom)');
  console.log('======================================================================\n');

  // 1. Get or create product
  const products = await supabaseService.getProducts();
  let product = products.find((p) => p.productName.toLowerCase().includes('banarasi'));

  if (!product) {
    product = await supabaseService.createProduct({
      productName: 'Banarasi Silk Saree',
      category: 'Silk Saree',
      price: 4999,
      offer: '10% OFF',
      description: 'Authentic Banarasi handloom saree crafted with pure golden zari work and rich heritage motifs.',
    });
  }

  console.log(`[1/6] Authoritative Product Record:`);
  console.log(`      ID: ${product.id}`);
  console.log(`      Name: ${product.productName}`);
  console.log(`      Price: ₹${product.price?.toLocaleString('en-IN')}`);
  console.log(`      Offer: ${product.offer}`);
  console.log(`      Category: ${product.category}`);

  // 2. Discover Deliverables
  const staticAssets = await supabaseService.getGeneratedAssetsByProductId(product.id);
  const videos = await supabaseService.getVideoGenerationsByProductId(product.id);
  const copy = await supabaseService.getMarketingCopyByProductId(product.id);

  console.log(`\n[2/6] Deliverable Inventory:`);
  console.log(`      Videos: ${videos.length} (Showcase, Luxury, Offer)`);
  console.log(`      Static Images: ${staticAssets.length} (Product Post, Offer Banner, 3 Carousel Slides)`);
  console.log(`      Marketing Copy: ${copy ? 'Available' : 'Missing'}`);

  // 3. Run Automated Multi-Modal QA
  console.log(`\n[3/6] Running Automated Multi-Modal QA (FFprobe + OpenCV + EasyOCR)...`);
  const qaRuns = await qaService.runFullProductQa(product.id);

  console.log(`      Completed ${qaRuns.length} QA evaluations:`);
  for (const qr of qaRuns) {
    const ocrSnippet = qr.ocrResult?.detectedText?.slice(0, 3)?.join(' | ') || 'None';
    console.log(`      • [${qr.assetType}] Status: ${qr.status} | Overall Score: ${qr.overallScore}/100 | Tech: ${qr.componentScores.technicalQuality} | Content: ${qr.componentScores.contentAccuracy} | OCR: ${qr.componentScores.ocrAccuracy} | OCR Text: [${ocrSnippet}]`);
    if (qr.criticalFailures.length > 0) {
      console.log(`        ⚠️ Critical Blockers: ${qr.criticalFailures.join(', ')}`);
    }
  }

  // 4. Human Review & Approval Workflow
  console.log(`\n[4/6] Simulating Human Review Decisions...`);
  // Approve all valid assets
  for (const qr of qaRuns) {
    if (qr.criticalFailures.length === 0) {
      await approvalService.approveAsset(
        product.id,
        qr.assetId,
        qr.assetType,
        'Senior Creative Director',
        'Verified accurate pricing, typography, brand aesthetics, and safe margins'
      );
      console.log(`      ✓ Approved ${qr.assetType} (Asset ID: ${qr.assetId})`);
    }
  }

  // 5. Check Publish Readiness Gate
  console.log(`\n[5/6] Evaluating Final Publish-Ready Gate...`);
  const readiness = await approvalService.checkPublishReadiness(product.id);

  console.log(`      Gate Status: ${readiness.status}`);
  console.log(`      Publish Ready: ${readiness.publishReady ? 'YES (PUBLISH_READY)' : 'NO (BLOCKED)'}`);
  console.log(`      Approved Assets: ${readiness.summary.approvedAssets}/${readiness.summary.totalRequiredAssets}`);
  console.log(`      Critical Failure Count: ${readiness.summary.criticalFailuresCount}`);

  // 6. Verification Summary
  console.log(`\n[6/6] Phase 5 Verification Complete!`);
  console.log(`======================================================================\n`);
}

runManualVerification().catch((err) => {
  console.error('[Manual Verification Failed]', err);
  process.exit(1);
});
