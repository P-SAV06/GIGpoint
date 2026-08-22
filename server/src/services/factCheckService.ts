import { Product, MarketingCopy, FactCheckResult } from '../types';
import { supabaseService } from './supabase';

export interface FactCheckEvaluation {
  result: FactCheckResult;
  contentAccuracyScore: number;
  criticalFailures: string[];
  warnings: string[];
}

export class FactCheckService {
  /**
   * Evaluates marketing copy text against authoritative Supabase product records.
   */
  public async verifyCopyClaims(
    product: Product,
    copy: MarketingCopy
  ): Promise<FactCheckEvaluation> {
    const verifiedClaims: string[] = [];
    const unsupportedClaims: string[] = [];
    const criticalFailures: string[] = [];
    const warnings: string[] = [];

    const kaladharInfo = await supabaseService.getKaladharProductByMatch(product.productName);

    const fullCopyText = `${copy.primaryCaption} ${copy.shortCaption} ${copy.cta} ${copy.hashtags.join(' ')}`.toLowerCase();
    const authoritativeText = `${product.productName} ${product.category} ${product.description || ''} ${kaladharInfo?.material || ''} ${kaladharInfo?.description || ''} ${kaladharInfo?.gi_information || ''}`.toLowerCase();

    // 1. Verify Product Name
    const nameWords = product.productName.toLowerCase().split(' ').filter((w) => w.length > 3);
    const hasName = nameWords.some((w) => fullCopyText.includes(w));
    if (hasName) {
      verifiedClaims.push(`Product identity matches: "${product.productName}"`);
    } else {
      unsupportedClaims.push('Product name is missing or misrepresented');
      warnings.push('PRODUCT_NAME_UNVERIFIED: Product name not clearly identified in copy');
    }

    // 2. Verify Price Accuracy
    if (product.price) {
      const priceStr = String(product.price);
      const formattedPrice = Number(product.price).toLocaleString('en-IN');
      const hasCorrectPrice = fullCopyText.includes(priceStr) || fullCopyText.includes(formattedPrice);

      // Check for price hallucination (e.g. ₹999 or ₹1,999 when price is ₹4,999)
      const priceMatches = fullCopyText.match(/₹\s*([0-9,]+)|rs\.?\s*([0-9,]+)/g) || [];
      let foundMismatch = false;

      for (const p of priceMatches) {
        const cleanVal = p.replace(/[^0-9]/g, '');
        if (cleanVal && cleanVal !== priceStr) {
          foundMismatch = true;
          unsupportedClaims.push(`Incorrect price claimed: ${p} (Actual DB price: ₹${formattedPrice})`);
          criticalFailures.push(`PRICE_MISMATCH: Copy states ${p}, but authoritative price is ₹${formattedPrice}`);
        }
      }

      if (hasCorrectPrice && !foundMismatch) {
        verifiedClaims.push(`Exact price verified: ₹${formattedPrice}`);
      }
    }

    // 3. Verify Offer / Discount Accuracy
    if (product.offer) {
      const offerLower = product.offer.toLowerCase();
      const cleanOfferNum = offerLower.replace(/[^0-9]/g, '');

      // Check if copy contains an unauthorized discount (e.g. 50% OFF, 70% OFF)
      const discountMatches = fullCopyText.match(/([0-9]+)%\s*off/g) || [];
      for (const d of discountMatches) {
        const dNum = d.replace(/[^0-9]/g, '');
        if (dNum !== cleanOfferNum) {
          unsupportedClaims.push(`Unauthorized discount claimed: ${d} (Actual DB offer: ${product.offer})`);
          criticalFailures.push(`OFFER_MISMATCH: Copy claims ${d}, but authoritative offer is ${product.offer}`);
        }
      }

      if (fullCopyText.includes(offerLower) || (cleanOfferNum && fullCopyText.includes(cleanOfferNum))) {
        verifiedClaims.push(`Authorized offer verified: ${product.offer}`);
      }
    } else {
      // If product has no offer, check if copy invented one
      if (fullCopyText.includes('% off') || fullCopyText.includes('discount')) {
        unsupportedClaims.push('Discount claimed on product with no authorized offer');
        criticalFailures.push('UNAUTHORIZED_OFFER: Copy advertises a discount, but no offer exists in database');
      }
    }

    // 4. Verify Material & Craft Claims
    const sensitiveMaterials = [
      'pure silk',
      'tussar silk',
      'chanderi',
      'katan silk',
      'georgette',
      'organza',
      'cotton',
      'linen',
      'zari',
      'pattu',
    ];

    for (const mat of sensitiveMaterials) {
      if (fullCopyText.includes(mat)) {
        if (authoritativeText.includes(mat)) {
          verifiedClaims.push(`Material claim verified: "${mat}"`);
        } else {
          unsupportedClaims.push(`Unverified material claim: "${mat}"`);
          warnings.push(`UNSUPPORTED_MATERIAL_CLAIM: "${mat}" is not explicitly in product metadata`);
        }
      }
    }

    // 5. Verify Certifications & GI Tag Claims
    if (fullCopyText.includes('gi tag') || fullCopyText.includes('geographical indication')) {
      if (authoritativeText.includes('gi tagged') || kaladharInfo?.gi_information) {
        verifiedClaims.push(`GI Tag status verified: ${kaladharInfo?.gi_information || 'Registered'}`);
      } else {
        unsupportedClaims.push('Unverified GI Tag claim in copy');
        criticalFailures.push('UNSUPPORTED_GI_CLAIM: Copy claims GI certification not present in database');
      }
    }

    // Calculate Content Accuracy Score (0-100)
    let score = 100.0;
    score -= criticalFailures.length * 40.0;
    score -= warnings.length * 15.0;
    score = Math.max(0.0, Math.min(100.0, score));

    const status = criticalFailures.length > 0 ? 'FAIL' : (warnings.length > 0 ? 'WARNING' : 'PASS');

    return {
      result: {
        verifiedClaims,
        unsupportedClaims,
        status,
        details: `Verified ${verifiedClaims.length} claims. Detected ${unsupportedClaims.length} unsupported claims.`,
      },
      contentAccuracyScore: score,
      criticalFailures,
      warnings,
    };
  }
}

export const factCheckService = new FactCheckService();
