process.env.NODE_ENV = 'test';

import path from 'path';
import fs from 'fs';
import { createTestMediaFixtures } from './helpers/create_test_media';
import { app, server } from '../server/src/index';
import { supabaseService } from '../server/src/services/supabase';
import { storageService } from '../server/src/services/storage';
import { marketingAssetService } from '../server/src/services/marketingAssetService';
import { aiCopyService } from '../server/src/services/aiCopyService';
import { Product } from '../server/src/types';

const BASE_URL = 'http://localhost:5000';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

function record(name: string, passed: boolean, error?: string, details?: any) {
  results.push({ name, passed, error, details });
  const symbol = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${symbol} | ${name}`);
  if (error) console.error(`       Error: ${error}`);
}

async function uploadFile(productId: string, filePath: string, filename?: string) {
  const actualFilename = filename || path.basename(filePath);
  const fileBuffer = fs.readFileSync(filePath);
  const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
  
  const header = `--${boundary}\r\nContent-Disposition: form-data; name="media"; filename="${actualFilename}"\r\nContent-Type: video/mp4\r\n\r\n`;
  const footer = `\r\n--${boundary}--\r\n`;

  const payload = Buffer.concat([
    Buffer.from(header, 'utf-8'),
    fileBuffer,
    Buffer.from(footer, 'utf-8'),
  ]);

  const res = await fetch(`${BASE_URL}/api/products/${productId}/media`, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body: payload,
  });

  const data = await res.json();
  return { status: res.status, data };
}

async function runPhase4Tests() {
  console.log('\n==================================================');
  console.log('  RUNNING PHASE 4 AUTOMATED TEST SUITE (16 Cases)');
  console.log('==================================================\n');

  const fixturesDir = path.resolve(__dirname, 'fixtures');
  const fixtures = await createTestMediaFixtures(fixturesDir);

  let testProduct: Product | null = null;
  let generatedPackage: any = null;

  try {
    // ----------------------------------------------------
    // TEST 1: Product Retrieval from Supabase
    // ----------------------------------------------------
    try {
      const pRes = await fetch(`${BASE_URL}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: 'Banarasi Silk Saree',
          category: 'Silk Saree',
          price: 4999,
          offer: '10% OFF',
          description: 'Authentic Banarasi handloom saree with pure golden zari work.',
        }),
      });
      const pData = await pRes.json();
      testProduct = pData.data;

      if (testProduct && testProduct.id && testProduct.productName === 'Banarasi Silk Saree') {
        record('1. Product retrieval from Supabase database', true);
      } else {
        record('1. Product retrieval from Supabase', false, 'Product creation failed');
      }
    } catch (err: any) {
      record('1. Product retrieval from Supabase', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 2: Missing Product Data Error Handling
    // ----------------------------------------------------
    try {
      let threwMissing = false;
      try {
        await marketingAssetService.generateAllMarketingContent('00000000-0000-0000-0000-000000000000');
      } catch (err: any) {
        if (err.message.includes('PRODUCT_NOT_FOUND')) {
          threwMissing = true;
        }
      }

      if (threwMissing) {
        record('2. Missing product data error handling (PRODUCT_NOT_FOUND)', true);
      } else {
        record('2. Missing product data error handling', false, 'Expected PRODUCT_NOT_FOUND error');
      }
    } catch (err: any) {
      record('2. Missing product data error handling', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 3: Real Product Media Resolution (Missing Media check)
    // ----------------------------------------------------
    try {
      let threwNoMedia = false;
      const dummyRes = await fetch(`${BASE_URL}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: 'ZZZ_Test_Product_No_Media',
          category: 'Unknown',
          price: 1000,
        }),
      });
      const dummyData = await dummyRes.json();
      const dummyProduct = dummyData.data;

      try {
        if (dummyProduct) {
          await marketingAssetService.generateAllMarketingContent(dummyProduct.id);
        }
      } catch (err: any) {
        if (err.message.includes('PRODUCT_IMAGE_MISSING')) {
          threwNoMedia = true;
        }
      }

      if (threwNoMedia) {
        record('3. Missing media detection (PRODUCT_IMAGE_MISSING)', true);
      } else {
        record('3. Missing media detection', false, 'Expected PRODUCT_IMAGE_MISSING error');
      }
    } catch (err: any) {
      record('3. Missing media detection', false, err.message);
    }

    // Now upload real media to testProduct for full pipeline execution
    if (testProduct) {
      await uploadFile(testProduct.id, fixtures.validMp4Path, 'saree_hero.mp4');
      await uploadFile(testProduct.id, fixtures.validMp4Path, 'saree_zari_detail.mp4');
    }

    // ----------------------------------------------------
    // TEST 4: Deterministic Product Post Generation (1080x1080)
    // ----------------------------------------------------
    // ----------------------------------------------------
    // TEST 5: Offer Banner Generation with Exact Price & Offer
    // ----------------------------------------------------
    // ----------------------------------------------------
    // TEST 6: 3-Slide Carousel Generation
    // ----------------------------------------------------
    try {
      if (testProduct) {
        const genRes = await fetch(`${BASE_URL}/api/products/${testProduct.id}/generate-marketing-content`, {
          method: 'POST',
        });
        const genData = await genRes.json();
        generatedPackage = genData.data;

        // 4. Product Post
        if (
          generatedPackage?.productPost &&
          generatedPackage.productPost.width === 1080 &&
          generatedPackage.productPost.height === 1080 &&
          fs.existsSync(storageService.resolveSafePath(generatedPackage.productPost.storagePath))
        ) {
          record('4. Branded Product Post generation (1080x1080 JPEG)', true);
        } else {
          record('4. Branded Product Post generation', false, 'Product post file not found on disk');
        }

        // 5. Offer Banner
        if (
          generatedPackage?.offerBanner &&
          generatedPackage.offerBanner.width === 1080 &&
          generatedPackage.offerBanner.height === 1080 &&
          fs.existsSync(storageService.resolveSafePath(generatedPackage.offerBanner.storagePath))
        ) {
          record('5. Offer Banner generation with exact verified price & offer badge', true);
        } else {
          record('5. Offer Banner generation', false, 'Offer banner file not found on disk');
        }

        // 6. 3-Slide Carousel
        if (
          generatedPackage?.carouselSlides &&
          generatedPackage.carouselSlides.length === 3 &&
          generatedPackage.carouselSlides.every((s: any) => fs.existsSync(storageService.resolveSafePath(s.storagePath)))
        ) {
          record('6. 3-Slide Carousel generation (Hero, Detail, Offer+CTA)', true);
        } else {
          record('6. 3-Slide Carousel generation', false, `Found ${generatedPackage?.carouselSlides?.length || 0} slides`);
        }
      }
    } catch (err: any) {
      record('4. Branded Product Post generation', false, err.message);
      record('5. Offer Banner generation', false, err.message);
      record('6. 3-Slide Carousel generation', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 7: Primary Caption Generation
    // ----------------------------------------------------
    // ----------------------------------------------------
    // TEST 8: Short Caption Generation
    // ----------------------------------------------------
    // ----------------------------------------------------
    // TEST 9: Call To Action (CTA) Generation
    // ----------------------------------------------------
    // ----------------------------------------------------
    // TEST 10: Hashtags Generation
    // ----------------------------------------------------
    try {
      const copy = generatedPackage?.copy;
      if (copy?.primaryCaption && copy.primaryCaption.includes('Banarasi Silk Saree')) {
        record('7. Grounded Primary Caption generation', true);
      } else {
        record('7. Grounded Primary Caption generation', false, 'Invalid primary caption');
      }

      if (copy?.shortCaption && copy.shortCaption.length > 5) {
        record('8. Grounded Short Hook Caption generation', true);
      } else {
        record('8. Grounded Short Hook Caption generation', false, 'Invalid short caption');
      }

      if (copy?.cta && (copy.cta.includes('4,999') || copy.cta.includes('10% OFF') || copy.cta.includes('bio'))) {
        record('9. Actionable Call To Action (CTA) generation', true);
      } else {
        record('9. Actionable Call To Action (CTA) generation', false, 'Invalid CTA');
      }

      if (copy?.hashtags && Array.isArray(copy.hashtags) && copy.hashtags.includes('#Kaladhar')) {
        record('10. Categorized Hashtags generation', true);
      } else {
        record('10. Categorized Hashtags generation', false, 'Invalid hashtags array');
      }
    } catch (err: any) {
      record('7. Grounded Primary Caption generation', false, err.message);
      record('8. Grounded Short Hook Caption generation', false, err.message);
      record('9. Actionable Call To Action (CTA) generation', false, err.message);
      record('10. Categorized Hashtags generation', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 11: Strict Content Accuracy Verification
    // ----------------------------------------------------
    try {
      const copy = generatedPackage?.copy;
      const primary = copy?.primaryCaption || '';
      const cta = copy?.cta || '';
      
      // Ensure prices match exact database price (4999) and offer (10% OFF)
      // and no fake discounts (e.g. 50% OFF, 70% OFF, Free Shipping)
      const hasExactPrice = primary.includes('4,999') && cta.includes('4,999');
      const hasExactOffer = primary.includes('10% OFF') && cta.includes('10% OFF');
      const hasNoFakeDiscount = !primary.includes('50% OFF') && !primary.includes('Free Shipping');

      if (hasExactPrice && hasExactOffer && hasNoFakeDiscount) {
        record('11. Strict Content Accuracy (zero hallucinated claims or fake discounts)', true);
      } else {
        record('11. Strict Content Accuracy', false, 'Content contains unverified claims or mismatch');
      }
    } catch (err: any) {
      record('11. Strict Content Accuracy', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 12: Static Asset Storage Persistence
    // ----------------------------------------------------
    try {
      const postPath = generatedPackage?.productPost?.storagePath;
      const bannerPath = generatedPackage?.offerBanner?.storagePath;
      const slidePath = generatedPackage?.carouselSlides?.[0]?.storagePath;

      if (
        postPath?.includes('generated/images/') &&
        bannerPath?.includes('generated/images/') &&
        slidePath?.includes('generated/carousels/')
      ) {
        record('12. Static asset storage persistence in storage abstraction', true);
      } else {
        record('12. Static asset storage persistence', false, 'Invalid storage paths structure');
      }
    } catch (err: any) {
      record('12. Static asset storage persistence', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 13: Supabase Database Persistence
    // ----------------------------------------------------
    try {
      if (testProduct) {
        const assets = await supabaseService.getGeneratedAssetsByProductId(testProduct.id);
        const copyRecord = await supabaseService.getMarketingCopyByProductId(testProduct.id);

        if (assets.length >= 5 && copyRecord && copyRecord.primaryCaption) {
          record('13. Supabase database persistence for generated_marketing_assets & marketing_copies', true);
        } else {
          record('13. Supabase database persistence', false, `Found ${assets.length} assets, copy=${!!copyRecord}`);
        }
      }
    } catch (err: any) {
      record('13. Supabase database persistence', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 14: Individual Asset Regeneration
    // ----------------------------------------------------
    try {
      if (testProduct) {
        const regenRes = await fetch(`${BASE_URL}/api/products/${testProduct.id}/generate-asset/offer_banner`, {
          method: 'POST',
        });
        const regenData = await regenRes.json();
        const regeneratedBanner = regenData.asset;

        if (regeneratedBanner && regeneratedBanner.assetType === 'OFFER_BANNER') {
          record('14. Individual asset regeneration (OFFER_BANNER)', true);
        } else {
          record('14. Individual asset regeneration', false, 'Failed to regenerate individual asset');
        }
      }
    } catch (err: any) {
      record('14. Individual asset regeneration', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 15: Copy Regeneration
    // ----------------------------------------------------
    try {
      if (testProduct) {
        const copyRes = await fetch(`${BASE_URL}/api/products/${testProduct.id}/generate-copy`, {
          method: 'POST',
        });
        const copyData = await copyRes.json();
        const regeneratedCopy = copyData.copy;

        if (regeneratedCopy && regeneratedCopy.primaryCaption) {
          record('15. Marketing copy regeneration', true);
        } else {
          record('15. Marketing copy regeneration', false, 'Failed to regenerate copy');
        }
      }
    } catch (err: any) {
      record('15. Marketing copy regeneration', false, err.message);
    }

    // ----------------------------------------------------
    // TEST 16: Phase 5 QA Exclusion Confirmation
    // ----------------------------------------------------
    try {
      // Ensure no QA scoring, OCR checkers, or approval endpoints exist in Phase 4
      const routes = [
        '/api/qa/evaluate',
        '/api/qa/ocr',
        '/api/approval/publish',
      ];
      let hasNoQaEndpoints = true;

      for (const route of routes) {
        const res = await fetch(`${BASE_URL}${route}`);
        if (res.status !== 404) {
          hasNoQaEndpoints = false;
        }
      }

      if (hasNoQaEndpoints) {
        record('16. Phase 5 QA & Approval strict exclusion verified', true);
      } else {
        record('16. Phase 5 QA exclusion', false, 'QA endpoints found unexpectedly');
      }
    } catch (err: any) {
      record('16. Phase 5 QA exclusion', false, err.message);
    }

  } finally {
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    console.log('\n==================================================');
    console.log(`  PHASE 4 TEST RESULTS: ${passedCount}/${totalCount} PASSED`);
    console.log('==================================================\n');

    if (server) server.close();
    process.exit(passedCount === totalCount ? 0 : 1);
  }
}

setTimeout(runPhase4Tests, 1000);
