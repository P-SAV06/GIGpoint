import { Product, MarketingCopy } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { supabaseService } from './supabase';

export class AiCopyService {
  /**
   * Generates grounded, factual marketing copy strictly from product metadata in the database.
   */
  public async generateCopy(product: Product): Promise<MarketingCopy> {
    if (!product || !product.productName) {
      throw new Error('Cannot generate copy: Product or product name is missing.');
    }

    const name = product.productName.trim();
    const category = product.category.trim();
    const priceFormatted = product.price
      ? `₹${Number(product.price).toLocaleString('en-IN')}`
      : '';
    const offer = product.offer ? product.offer.trim() : null;
    const description = product.description ? product.description.trim() : '';

    // Check if rich catalog entry exists in kaladhar_products table
    const kaladharInfo = await supabaseService.getKaladharProductByMatch(name);

    // 1. Primary Caption (Grounded exclusively in database fields)
    let primaryCaption = `✨ ${name}\n\n`;
    
    if (description) {
      primaryCaption += `${description}\n\n`;
    } else if (kaladharInfo?.description) {
      primaryCaption += `${kaladharInfo.description.slice(0, 300)}...\n\n`;
    }

    // Add verified attributes from database
    const dbAttributes: string[] = [];
    if (kaladharInfo?.material) dbAttributes.push(`🧵 Material: ${kaladharInfo.material}`);
    if (kaladharInfo?.region) dbAttributes.push(`📍 Origin/Region: ${kaladharInfo.region}`);
    if (kaladharInfo?.weaving_technique) dbAttributes.push(`🪡 Craft: ${kaladharInfo.weaving_technique}`);
    if (kaladharInfo?.gi_information) dbAttributes.push(`🏷️ GI Tag: ${kaladharInfo.gi_information}`);
    if (kaladharInfo?.dimensions) dbAttributes.push(`📏 Dimensions: ${kaladharInfo.dimensions}`);

    if (dbAttributes.length > 0) {
      primaryCaption += `${dbAttributes.join('\n')}\n\n`;
    }

    if (offer && priceFormatted) {
      primaryCaption += `🏷️ Special Offer: Available now at ${priceFormatted} (${offer}).\n`;
    } else if (priceFormatted) {
      primaryCaption += `🏷️ Price: ${priceFormatted}.\n`;
    } else if (offer) {
      primaryCaption += `🏷️ Special Offer: ${offer}.\n`;
    }

    // 2. Short Caption
    let shortCaption = `Experience the ${name}`;
    if (offer) {
      shortCaption += ` — now with ${offer}!`;
    } else if (priceFormatted) {
      shortCaption += ` for ${priceFormatted}.`;
    } else {
      shortCaption += '.';
    }

    // 3. Call to Action (CTA)
    let cta = 'Tap the link in bio to shop the collection';
    if (priceFormatted && offer) {
      cta = `Shop the ${name} now at ${priceFormatted} (${offer}) — link in bio.`;
    } else if (priceFormatted) {
      cta = `Order yours today for ${priceFormatted} — link in bio.`;
    }

    // 4. Hashtags derived from database fields
    const cleanTag = (str: string) => str.replace(/[^a-zA-Z0-9]/g, '');
    const productTag = `#${cleanTag(name)}`;
    const categoryTag = `#${cleanTag(category)}`;
    const regionTag = kaladharInfo?.region ? `#${cleanTag(kaladharInfo.region.split(',')[0])}` : '';

    const baseTags = [
      '#Kaladhar',
      '#IndianHandloom',
      '#HandloomHeritage',
      '#ArtisanalLuxury',
      '#IndianCraftsmanship',
      '#TraditionalWeaves',
    ];

    const specificTags = [productTag, categoryTag, regionTag].filter(
      (t) => t.length > 2 && !baseTags.includes(t)
    );

    const hashtags = Array.from(new Set([...specificTags, ...baseTags]));

    return {
      id: uuidv4(),
      productId: product.id,
      primaryCaption,
      shortCaption,
      cta,
      hashtags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

export const aiCopyService = new AiCopyService();
