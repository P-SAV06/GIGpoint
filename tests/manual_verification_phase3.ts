import path from 'path';
import fs from 'fs';
import { supabaseService } from '../server/src/services/supabase';
import { storageService } from '../server/src/services/storage';
import { videoGenerationWorker } from '../server/src/worker/videoGenerationWorker';
import { phase2Worker } from '../server/src/worker/index';
import { createTestMediaFixtures } from './helpers/create_test_media';

async function main() {
  console.log('\n==================================================');
  console.log('  KALADHAR AI CONTENTFLOW — PHASE 3 MANUAL VERIFICATION');
  console.log('  Target: Banarasi Silk Saree (Price: ₹4,999, Offer: 10% OFF)');
  console.log('==================================================\n');

  // 1. Fetch or initialize Banarasi Silk Saree product
  const products = await supabaseService.getProducts();
  let product = products.find((p) => p.productName.toLowerCase().includes('banarasi'));

  if (!product) {
    console.log('[Setup] Creating Banarasi Silk Saree in Supabase...');
    product = await supabaseService.createProduct({
      productName: 'Banarasi Silk Saree',
      category: 'Silk Saree',
      price: 4999,
      offer: '10% OFF',
      description: 'Handwoven pure Banarasi silk saree with authentic golden zari borders.',
    });
  }

  console.log(`[Product Found] ID: ${product.id}`);
  console.log(`  Name: ${product.productName}`);
  console.log(`  Category: ${product.category}`);
  console.log(`  Price: ₹${product.price}`);
  console.log(`  Offer: ${product.offer}\n`);

  // 2. Ensure media exists
  let mediaList = await supabaseService.getMediaByProductId(product.id);
  const videoMedia = mediaList.filter((m) => m.type === 'VIDEO');

  if (videoMedia.length === 0) {
    console.log('[Setup] Ingesting test videos for Banarasi Silk Saree...');
    const fixturesDir = path.resolve(__dirname, 'fixtures');
    const fixtures = await createTestMediaFixtures(fixturesDir);

    const destRelative1 = `products/${product.id}/videos/saree_hero.mp4`;
    const destRelative2 = `products/${product.id}/videos/saree_zari_detail.mp4`;
    const destRelative3 = `products/${product.id}/videos/saree_offer_drape.mp4`;

    const destAbs1 = storageService.resolveSafePath(destRelative1);
    const destAbs2 = storageService.resolveSafePath(destRelative2);
    const destAbs3 = storageService.resolveSafePath(destRelative3);

    fs.mkdirSync(path.dirname(destAbs1), { recursive: true });
    fs.copyFileSync(fixtures.validMp4Path, destAbs1);
    fs.copyFileSync(fixtures.validMp4Path, destAbs2);
    fs.copyFileSync(fixtures.validMp4Path, destAbs3);

    await supabaseService.createMedia({
      productId: product.id,
      type: 'VIDEO',
      storagePath: destRelative1,
      filename: 'saree_hero.mp4',
      mimeType: 'video/mp4',
      durationSeconds: 5.0,
      width: 1920,
      height: 1080,
      fileSizeBytes: fs.statSync(destAbs1).size,
    });

    await supabaseService.createMedia({
      productId: product.id,
      type: 'VIDEO',
      storagePath: destRelative2,
      filename: 'saree_zari_detail.mp4',
      mimeType: 'video/mp4',
      durationSeconds: 5.0,
      width: 1920,
      height: 1080,
      fileSizeBytes: fs.statSync(destAbs2).size,
    });

    await supabaseService.createMedia({
      productId: product.id,
      type: 'VIDEO',
      storagePath: destRelative3,
      filename: 'saree_offer_drape.mp4',
      mimeType: 'video/mp4',
      durationSeconds: 5.0,
      width: 1920,
      height: 1080,
      fileSizeBytes: fs.statSync(destAbs3).size,
    });
  }

  // 3. Ensure Phase 2 clip analyses exist
  let analyses = await supabaseService.getClipAnalysesByProductId(product.id);
  if (analyses.length === 0) {
    console.log('[Setup] Running Phase 2 Analysis Pipeline...');
    const job = await supabaseService.createProcessingJob(product.id);
    await phase2Worker.processJob(job.id, product.id);
    analyses = await supabaseService.getClipAnalysesByProductId(product.id);
  }

  console.log(`[Phase 2 Ready] ${analyses.length} ranked clips available.`);

  // 4. Generate all 3 final marketing videos (SHOWCASE, LUXURY, OFFER)
  console.log('\n--------------------------------------------------');
  console.log('[Phase 3] Generating All 3 Marketing Videos (9:16 Vertical)...');
  console.log('--------------------------------------------------');

  const generatedVideos = await videoGenerationWorker.generateAllVideosForProduct(product.id);

  console.log('\n==================================================');
  console.log('  PHASE 3 VIDEO GENERATION RESULTS');
  console.log('==================================================');

  for (const video of generatedVideos) {
    const absPath = storageService.resolveSafePath(video.outputStoragePath!);
    const fileSize = fs.existsSync(absPath) ? fs.statSync(absPath).size : 0;
    const thumbPath = video.thumbnailStoragePath
      ? storageService.resolveSafePath(video.thumbnailStoragePath)
      : '';
    const thumbSize = fs.existsSync(thumbPath) ? fs.statSync(thumbPath).size : 0;

    console.log(`\n🎬 Strategy: ${video.strategyType}`);
    console.log(`   Status: ${video.status}`);
    console.log(`   Version: v${video.version}`);
    console.log(`   Resolution: ${video.width}×${video.height} (9:16 vertical)`);
    console.log(`   Duration: ${video.durationSeconds}s`);
    console.log(`   Video File: ${video.outputStoragePath} (${(fileSize / 1024).toFixed(1)} KB)`);
    console.log(`   Thumbnail: ${video.thumbnailStoragePath} (${(thumbSize / 1024).toFixed(1)} KB)`);
    console.log(`   Render Metadata:`, JSON.stringify(video.renderMetadata, null, 2));
  }

  // 5. Test individual regeneration (e.g. LUXURY v2)
  console.log('\n--------------------------------------------------');
  console.log('[Phase 3] Testing Individual Strategy Regeneration: LUXURY (v2)...');
  console.log('--------------------------------------------------');

  const regenLuxury = await videoGenerationWorker.generateSingleStrategy(product.id, 'LUXURY');
  console.log(`[Regeneration OK] LUXURY v${regenLuxury.version} rendered: ${regenLuxury.outputStoragePath}`);

  console.log('\n==================================================');
  console.log('  PHASE 3 VERIFICATION COMPLETED SUCCESSFULLY!');
  console.log('==================================================\n');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Verification Error]', err);
  process.exit(1);
});
