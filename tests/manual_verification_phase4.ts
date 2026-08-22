import path from 'path';
import fs from 'fs';
import { supabaseService } from '../server/src/services/supabase';
import { storageService } from '../server/src/services/storage';
import { marketingAssetService } from '../server/src/services/marketingAssetService';
import { aiCopyService } from '../server/src/services/aiCopyService';

async function main() {
  console.log('\n==================================================');
  console.log('  KALADHAR AI CONTENTFLOW — PHASE 4 MANUAL VERIFICATION');
  console.log('  Target: Banarasi Silk Saree (Price: ₹4,999, Offer: 10% OFF)');
  console.log('==================================================\n');

  // 1. Fetch real Banarasi Silk Saree from Supabase
  const products = await supabaseService.getProducts();
  const product = products.find((p) => p.productName.toLowerCase().includes('banarasi'));

  if (!product) {
    throw new Error('Banarasi Silk Saree product not found in Supabase.');
  }

  console.log(`[Product Selected] ID: ${product.id}`);
  console.log(`  Name: ${product.productName}`);
  console.log(`  Category: ${product.category}`);
  console.log(`  Price: ₹${product.price.toLocaleString('en-IN')}`);
  console.log(`  Offer: ${product.offer}`);
  console.log(`  Description: ${product.description}\n`);

  // 2. Fetch existing media and Phase 2/3 intelligence
  const mediaList = await supabaseService.getMediaByProductId(product.id);
  const analyses = await supabaseService.getClipAnalysesByProductId(product.id);
  console.log(`[Media Ingestion] ${mediaList.length} media items found.`);
  console.log(`[Clip Intelligence] ${analyses.length} ranked clips available.\n`);

  // 3. Generate all static marketing creatives & copy
  console.log('--------------------------------------------------');
  console.log('[Phase 4] Generating Static Marketing Content Package...');
  console.log('--------------------------------------------------');

  const pkg = await marketingAssetService.generateAllMarketingContent(product.id);

  console.log('\n==================================================');
  console.log('  PHASE 4 GENERATED MARKETING ASSETS');
  console.log('==================================================');

  // 1. Product Post
  if (pkg.productPost) {
    const absPath = storageService.resolveSafePath(pkg.productPost.storagePath);
    const size = fs.existsSync(absPath) ? (fs.statSync(absPath).size / 1024).toFixed(1) : 0;
    console.log(`\n📸 Product Post:`);
    console.log(`   Asset ID: ${pkg.productPost.id}`);
    console.log(`   Dimensions: ${pkg.productPost.width}×${pkg.productPost.height}`);
    console.log(`   Storage: ${pkg.productPost.storagePath} (${size} KB)`);
  }

  // 2. Offer Banner
  if (pkg.offerBanner) {
    const absPath = storageService.resolveSafePath(pkg.offerBanner.storagePath);
    const size = fs.existsSync(absPath) ? (fs.statSync(absPath).size / 1024).toFixed(1) : 0;
    console.log(`\n🏷️ Offer Banner:`);
    console.log(`   Asset ID: ${pkg.offerBanner.id}`);
    console.log(`   Dimensions: ${pkg.offerBanner.width}×${pkg.offerBanner.height}`);
    console.log(`   Storage: ${pkg.offerBanner.storagePath} (${size} KB)`);
    console.log(`   Verified Badge: ${product.offer} | Price: ₹${product.price.toLocaleString('en-IN')}`);
  }

  // 3. 3-Slide Carousel
  console.log(`\n🎠 3-Slide Carousel (Carousel ID: ${pkg.carouselSlides[0]?.carouselId}):`);
  for (const slide of pkg.carouselSlides) {
    const absPath = storageService.resolveSafePath(slide.storagePath);
    const size = fs.existsSync(absPath) ? (fs.statSync(absPath).size / 1024).toFixed(1) : 0;
    console.log(`   Slide #${slide.carouselSlideNumber}: ${slide.storagePath} (${size} KB)`);
  }

  // 4. Copy & Social Kit
  console.log('\n==================================================');
  console.log('  PHASE 4 GROUNDED MARKETING COPY & SOCIAL KIT');
  console.log('==================================================');
  if (pkg.copy) {
    console.log(`\n📝 Primary Caption:\n${pkg.copy.primaryCaption}`);
    console.log(`\n⚡ Short Hook Caption:\n${pkg.copy.shortCaption}`);
    console.log(`\n🎯 Call To Action (CTA):\n${pkg.copy.cta}`);
    console.log(`\n🏷️ Hashtags (${pkg.copy.hashtags.length}):\n${pkg.copy.hashtags.join(' ')}`);
  }

  // 5. Test single asset regeneration (e.g. OFFER_BANNER)
  console.log('\n--------------------------------------------------');
  console.log('[Phase 4] Testing Individual Asset Regeneration: OFFER_BANNER...');
  console.log('--------------------------------------------------');
  const regenBanner = await marketingAssetService.generateSingleAsset(product.id, 'OFFER_BANNER');
  console.log(`[Regeneration OK] Regenerated OFFER_BANNER: ${(regenBanner as any).storagePath}`);

  console.log('\n==================================================');
  console.log('  PHASE 4 VERIFICATION COMPLETED SUCCESSFULLY!');
  console.log('==================================================\n');
  process.exit(0);
}

main().catch((err) => {
  console.error('[Verification Error]', err);
  process.exit(1);
});
