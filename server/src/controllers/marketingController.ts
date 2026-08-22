import { Request, Response } from 'express';
import fs from 'fs';
import { supabaseService } from '../services/supabase';
import { storageService } from '../services/storage';
import { marketingAssetService } from '../services/marketingAssetService';
import { aiCopyService } from '../services/aiCopyService';
import { MarketingAssetType } from '../types';

export const marketingController = {
  async generateAllContent(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const result = await marketingAssetService.generateAllMarketingContent(id);
      res.status(200).json({ success: true, data: result });
    } catch (err: any) {
      console.error('Error generating marketing content:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to generate marketing content',
      });
    }
  },

  async generateSingleAsset(req: Request, res: Response): Promise<void> {
    try {
      const { id, assetType } = req.params;
      const typeUpper = assetType.toUpperCase() as MarketingAssetType;

      if (!['PRODUCT_POST', 'OFFER_BANNER', 'CAROUSEL_SLIDE'].includes(typeUpper)) {
        res.status(400).json({
          success: false,
          error: `Invalid asset type: ${assetType}. Must be PRODUCT_POST, OFFER_BANNER, or CAROUSEL_SLIDE.`,
        });
        return;
      }

      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const result = await marketingAssetService.generateSingleAsset(id, typeUpper);
      res.status(200).json({ success: true, asset: result });
    } catch (err: any) {
      console.error('Error generating single asset:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to regenerate asset',
      });
    }
  },

  async generateCopy(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ success: false, error: 'Product not found' });
        return;
      }

      const copy = await aiCopyService.generateCopy(product);
      const saved = await supabaseService.saveMarketingCopy(copy);

      res.status(200).json({ success: true, copy: saved });
    } catch (err: any) {
      console.error('Error generating copy:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to regenerate copy',
      });
    }
  },

  async getMarketingContent(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const assets = await supabaseService.getGeneratedAssetsByProductId(id);
      const copy = await supabaseService.getMarketingCopyByProductId(id);

      const productPost = assets.find((a) => a.assetType === 'PRODUCT_POST');
      const offerBanner = assets.find((a) => a.assetType === 'OFFER_BANNER');
      const carouselSlides = assets
        .filter((a) => a.assetType === 'CAROUSEL_SLIDE')
        .sort((a, b) => (a.carouselSlideNumber || 0) - (b.carouselSlideNumber || 0));

      res.status(200).json({
        success: true,
        data: {
          productPost,
          offerBanner,
          carouselSlides,
          copy,
          allAssets: assets,
        },
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to fetch marketing content',
      });
    }
  },

  async streamAsset(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const asset = await supabaseService.getGeneratedAssetById(id);

      if (!asset || !asset.storagePath) {
        res.status(404).json({ success: false, error: 'Asset not found' });
        return;
      }

      const absolutePath = storageService.resolveSafePath(asset.storagePath);
      if (!fs.existsSync(absolutePath)) {
        res.status(404).json({ success: false, error: 'Asset file missing from disk' });
        return;
      }

      const contentType = asset.format.toUpperCase() === 'PNG' ? 'image/png' : 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      fs.createReadStream(absolutePath).pipe(res);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  },
};
