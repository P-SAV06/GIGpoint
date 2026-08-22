import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { v4 as uuidv4 } from 'uuid';
import { supabaseService } from './supabase';
import { storageService } from './storage';
import { aiCopyService } from './aiCopyService';
import { frameExtractorService } from './frameExtractor';
import { config } from '../config';
import {
  Product,
  MediaItem,
  ClipAnalysis,
  GeneratedMarketingAsset,
  MarketingCopy,
  MarketingContentPackage,
  MarketingAssetType,
} from '../types';

const execFileAsync = promisify(execFile);

export class MarketingAssetService {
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
   * Downloads and ingests authentic product images from the database catalog (kaladhar_products / media_index).
   */
  private async downloadAndIngestDatabaseImages(product: Product): Promise<string[]> {
    const urls = await supabaseService.getDatabaseImagesForProduct(product.productName, product.category);
    const downloadedPaths: string[] = [];
    if (urls.length === 0) return downloadedPaths;

    const pythonBin = this.getPythonPath();
    const downloadScript = `
import urllib.request, sys, os
urls = sys.argv[1].split(';;;')
target_dir = sys.argv[2]
os.makedirs(target_dir, exist_ok=True)
for i, u in enumerate(urls):
    if not u.strip(): continue
    out_file = os.path.join(target_dir, f"db_img_{i+1}.jpg")
    try:
        req = urllib.request.Request(
            u.strip(), 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req) as response, open(out_file, 'wb') as out_f:
            out_f.write(response.read())
        print(f"OK:{out_file}")
    except Exception as e:
        print(f"ERR:{e}")
`;

    const targetDir = storageService.resolveSafePath(`products/${product.id}/images`);
    fs.mkdirSync(targetDir, { recursive: true });

    try {
      const { stdout } = await execFileAsync(pythonBin, [
        '-c',
        downloadScript,
        urls.slice(0, 5).join(';;;'),
        targetDir,
      ]);

      const lines = stdout.split('\n');
      for (const line of lines) {
        if (line.startsWith('OK:')) {
          const filePath = line.replace('OK:', '').trim();
          if (fs.existsSync(filePath) && fs.statSync(filePath).size > 1000) {
            downloadedPaths.push(filePath);

            // Register in media table if not already registered
            const relativeStoragePath = `products/${product.id}/images/${path.basename(filePath)}`;
            const existingMedia = await supabaseService.getMediaByProductId(product.id);
            const alreadyExists = existingMedia.some((m) => m.storagePath === relativeStoragePath);

            if (!alreadyExists) {
              await supabaseService.createMedia({
                productId: product.id,
                type: 'IMAGE',
                storagePath: relativeStoragePath,
                filename: path.basename(filePath),
                mimeType: 'image/jpeg',
                width: 1080,
                height: 1080,
                fileSizeBytes: fs.statSync(filePath).size,
              });
            }
          }
        }
      }
    } catch (err: any) {
      console.warn('[MarketingAssetService] Image download note:', err.message);
    }

    return downloadedPaths;
  }

  /**
   * Resolves the best source image/frame paths for creative generation with flexible fallbacks:
   * 1. User-uploaded product images (if only 1, use smart crop/zoom for detail slide).
   * 2. Extracted representative frames from Phase 2 analyses.
   * 3. On-the-fly representative frames extracted from uploaded videos.
   * 4. Catalog database images.
   */
  private async resolveSourceImages(
    product: Product,
    mediaList: MediaItem[],
    analyses: ClipAnalysis[]
  ): Promise<{ heroPath: string; detailPath: string; generalPath: string }> {
    let heroPath = '';
    let detailPath = '';
    let generalPath = '';

    // 1. Check user-uploaded product images
    const imageMedia = mediaList.filter((m) => m.type === 'IMAGE' && m.status === 'READY');
    if (imageMedia.length > 0) {
      generalPath = storageService.resolveSafePath(imageMedia[0].storagePath);
      heroPath = generalPath;
      detailPath = imageMedia.length > 1
        ? storageService.resolveSafePath(imageMedia[1].storagePath)
        : generalPath;
    }

    // 2. If no images, check Phase 2 analyzed clips for representative frames
    if (!heroPath && analyses.length > 0) {
      for (const analysis of analyses) {
        if (analysis.representativeFrames && analysis.representativeFrames.length > 0) {
          const framePath = analysis.representativeFrames[0].filePath;
          if (fs.existsSync(framePath)) {
            if (analysis.shotType === 'full_product' || analysis.showcaseSuitability > 80) {
              if (!heroPath) heroPath = framePath;
            } else if (analysis.shotType === 'detail_texture' || analysis.luxurySuitability > 80) {
              if (!detailPath) detailPath = framePath;
            }
            if (!generalPath) generalPath = framePath;
          }
        }
      }
    }

    // 3. Fallback: extract frames on the fly from uploaded videos (Video-Only workflow)
    const videoMedia = mediaList.filter((m) => m.type === 'VIDEO' && m.status === 'READY');
    if ((!heroPath || !fs.existsSync(heroPath)) && videoMedia.length > 0) {
      const sourceVideo = storageService.resolveSafePath(videoMedia[0].storagePath);
      const tempDir = path.join(config.storage.dir, 'temp_frames', product.id, videoMedia[0].id);
      try {
        const frames = await frameExtractorService.extractFrames(
          sourceVideo,
          tempDir,
          { maxFrames: 3 }
        );
        if (frames.length > 0) {
          heroPath = frames[0].filePath;
          generalPath = frames[0].filePath;
          detailPath = frames.length > 1 ? frames[1].filePath : frames[0].filePath;
        }
      } catch (err: any) {
        console.warn('[MarketingAssetService] Video frame extraction note:', err.message);
      }
    }

    // 4. Fallback to catalog images if available
    if (!heroPath) {
      const dbImages = await this.downloadAndIngestDatabaseImages(product);
      if (dbImages.length > 0) {
        heroPath = dbImages[0] || '';
        detailPath = dbImages[1] || dbImages[0] || '';
        generalPath = dbImages[2] || dbImages[0] || '';
      }
    }

    if (!heroPath) heroPath = generalPath;
    if (!detailPath) detailPath = heroPath;

    return { heroPath, detailPath, generalPath };
  }

  /**
   * Generates all static marketing assets and copies for a product.
   */
  public async generateAllMarketingContent(productId: string): Promise<MarketingContentPackage> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    if (!product.productName || !product.category) {
      throw new Error('PRODUCT_DATA_MISSING: Product must have a name and category.');
    }

    const mediaList = await supabaseService.getMediaByProductId(productId);
    const analyses = await supabaseService.getClipAnalysesByProductId(productId);
    
    // Resolve authentic source images (user images, video frames, or catalog)
    const { heroPath, detailPath, generalPath } = await this.resolveSourceImages(
      product,
      mediaList,
      analyses
    );

    if (!heroPath && mediaList.length === 0) {
      throw new Error('PRODUCT_IMAGE_MISSING: At least 1 product image or video is required.');
    }

    const pythonBin = this.getPythonPath();
    const scriptPath = path.resolve(__dirname, '../../python/image_generator.py');

    const payload = JSON.stringify({
      productName: product.productName,
      category: product.category,
      price: product.price,
      offer: product.offer,
      description: product.description,
    });

    // 1. Generate Product Post (1:1)
    const postRelPath = `products/${product.id}/generated/images/product_post.jpg`;
    const postAbsPath = storageService.resolveSafePath(postRelPath);
    fs.mkdirSync(path.dirname(postAbsPath), { recursive: true });

    await execFileAsync(pythonBin, [
      scriptPath,
      'PRODUCT_POST',
      heroPath || generalPath,
      postAbsPath,
      payload,
    ]);

    const productPost = await supabaseService.saveGeneratedAsset({
      productId: product.id,
      assetType: 'PRODUCT_POST',
      storagePath: postRelPath,
      width: 1080,
      height: 1080,
      format: 'JPEG',
      status: 'READY',
    });

    // 2. Generate Offer Banner (9:16)
    const bannerRelPath = `products/${product.id}/generated/images/offer_banner.jpg`;
    const bannerAbsPath = storageService.resolveSafePath(bannerRelPath);
    fs.mkdirSync(path.dirname(bannerAbsPath), { recursive: true });

    await execFileAsync(pythonBin, [
      scriptPath,
      'OFFER_BANNER',
      heroPath || generalPath,
      bannerAbsPath,
      payload,
    ]);

    const offerBanner = await supabaseService.saveGeneratedAsset({
      productId: product.id,
      assetType: 'OFFER_BANNER',
      storagePath: bannerRelPath,
      width: 1080,
      height: 1080,
      format: 'JPEG',
      status: 'READY',
    });

    // 3. Generate 3-Slide Carousel (1:1)
    const carouselId = uuidv4();
    const carouselSlides: GeneratedMarketingAsset[] = [];
    const carouselSources = [heroPath, detailPath, heroPath];

    for (let slideNum = 1; slideNum <= 3; slideNum++) {
      const slideRelPath = `products/${product.id}/generated/carousels/slide_${slideNum}.jpg`;
      const slideAbsPath = storageService.resolveSafePath(slideRelPath);
      fs.mkdirSync(path.dirname(slideAbsPath), { recursive: true });

      const srcImg = carouselSources[slideNum - 1] || generalPath;
      await execFileAsync(pythonBin, [
        scriptPath,
        `CAROUSEL_SLIDE_${slideNum}`,
        srcImg,
        slideAbsPath,
        payload,
      ]);

      const slideAsset = await supabaseService.saveGeneratedAsset({
        productId: product.id,
        assetType: 'CAROUSEL_SLIDE',
        carouselSlideNumber: slideNum,
        carouselId,
        storagePath: slideRelPath,
        width: 1080,
        height: 1080,
        format: 'JPEG',
        status: 'READY',
      });

      carouselSlides.push(slideAsset);
    }

    // 4. Generate Marketing Copy
    const copy = await aiCopyService.generateCopy(product);
    const savedCopy = await supabaseService.saveMarketingCopy(copy);

    return {
      productPost,
      offerBanner,
      carouselSlides,
      copy: savedCopy,
    };
  }

  /**
   * Regenerates a single asset type.
   */
  public async generateSingleAsset(
    productId: string,
    assetType: MarketingAssetType
  ): Promise<GeneratedMarketingAsset | GeneratedMarketingAsset[]> {
    const product = await supabaseService.getProductById(productId);
    if (!product) throw new Error(`PRODUCT_NOT_FOUND: Product ${productId} not found`);

    const mediaList = await supabaseService.getMediaByProductId(productId);
    const analyses = await supabaseService.getClipAnalysesByProductId(productId);
    const { heroPath, detailPath, generalPath } = await this.resolveSourceImages(
      product,
      mediaList,
      analyses
    );

    const pythonBin = this.getPythonPath();
    const scriptPath = path.resolve(__dirname, '../../python/image_generator.py');

    const payload = JSON.stringify({
      productName: product.productName,
      category: product.category,
      price: product.price,
      offer: product.offer,
      description: product.description,
    });

    if (assetType === 'PRODUCT_POST') {
      const relPath = `products/${product.id}/generated/images/product_post.jpg`;
      const absPath = storageService.resolveSafePath(relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });

      await execFileAsync(pythonBin, [
        scriptPath,
        'PRODUCT_POST',
        heroPath || generalPath,
        absPath,
        payload,
      ]);

      return await supabaseService.saveGeneratedAsset({
        productId: product.id,
        assetType: 'PRODUCT_POST',
        storagePath: relPath,
        width: 1080,
        height: 1080,
        format: 'JPEG',
        status: 'READY',
      });
    } else if (assetType === 'OFFER_BANNER') {
      const relPath = `products/${product.id}/generated/images/offer_banner.jpg`;
      const absPath = storageService.resolveSafePath(relPath);
      fs.mkdirSync(path.dirname(absPath), { recursive: true });

      await execFileAsync(pythonBin, [
        scriptPath,
        'OFFER_BANNER',
        heroPath || generalPath,
        absPath,
        payload,
      ]);

      return await supabaseService.saveGeneratedAsset({
        productId: product.id,
        assetType: 'OFFER_BANNER',
        storagePath: relPath,
        width: 1080,
        height: 1080,
        format: 'JPEG',
        status: 'READY',
      });
    } else if (assetType === 'CAROUSEL_SLIDE') {
      const carouselId = uuidv4();
      const slides: GeneratedMarketingAsset[] = [];
      const sources = [heroPath, detailPath, heroPath];

      for (let i = 1; i <= 3; i++) {
        const relPath = `products/${product.id}/generated/carousels/slide_${i}.jpg`;
        const absPath = storageService.resolveSafePath(relPath);
        fs.mkdirSync(path.dirname(absPath), { recursive: true });

        await execFileAsync(pythonBin, [
          scriptPath,
          `CAROUSEL_SLIDE_${i}`,
          sources[i - 1] || generalPath,
          absPath,
          payload,
        ]);

        const slide = await supabaseService.saveGeneratedAsset({
          productId: product.id,
          assetType: 'CAROUSEL_SLIDE',
          carouselSlideNumber: i,
          carouselId,
          storagePath: relPath,
          width: 1080,
          height: 1080,
          format: 'JPEG',
          status: 'READY',
        });
        slides.push(slide);
      }
      return slides;
    }

    throw new Error(`Unknown asset type: ${assetType}`);
  }
}

export const marketingAssetService = new MarketingAssetService();
