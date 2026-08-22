import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config';
import {
  Product,
  MediaItem,
  ProcessingJob,
  CreateProductInput,
  ClipAnalysis,
  ShotType,
  RepresentativeFrame,
  CreativeStrategy,
  VideoGeneration,
  StrategyType,
  VideoGenerationStatus,
  RenderMetadata,
  GeneratedMarketingAsset,
  MarketingCopy,
  MarketingAssetType,
} from '../types';

export class SupabaseService {
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(config.supabase.url, config.supabase.anonKey, {
      auth: { persistSession: false },
    });
  }

  public getClient(): SupabaseClient {
    return this.client;
  }

  // ===================== PRODUCTS =====================

  public async createProduct(input: CreateProductInput): Promise<Product> {
    const { data, error } = await this.client
      .from('products')
      .insert({
        product_name: input.productName.trim(),
        category: input.category.trim(),
        price: input.price,
        offer: input.offer?.trim() || null,
        description: input.description?.trim() || null,
        status: 'DRAFT',
      })
      .select('*')
      .single();

    if (error) throw new Error(`Failed to create product in database: ${error.message}`);
    return this.mapProduct(data);
  }

  public async getProducts(): Promise<Product[]> {
    const { data, error } = await this.client
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch products: ${error.message}`);
    return (data || []).map(this.mapProduct);
  }

  public async getProductById(id: string): Promise<Product | null> {
    const { data, error } = await this.client
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch product by id: ${error.message}`);
    return data ? this.mapProduct(data) : null;
  }

  public async updateProductStatus(id: string, status: string): Promise<Product> {
    const { data, error } = await this.client
      .from('products')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(`Failed to update product status: ${error.message}`);
    return this.mapProduct(data);
  }

  public async getKaladharProductByMatch(name: string): Promise<any | null> {
    try {
      const clean = name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
      const firstWord = clean.split(' ')[0] || '';
      if (!firstWord) return null;

      const { data, error } = await this.client
        .from('kaladhar_products')
        .select('*')
        .ilike('product_name', `%${firstWord}%`)
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;
      return data;
    } catch {
      return null;
    }
  }

  public async getDatabaseImagesForProduct(name: string, category?: string): Promise<string[]> {
    try {
      const clean = name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
      const words = clean.split(' ').filter((w) => w.length > 2);
      const searchPattern = words.length > 0 ? `%${words[0]}%` : '%';

      const urls: string[] = [];

      // 1. Query kaladhar_products table for image_urls
      const { data: kpData } = await this.client
        .from('kaladhar_products')
        .select('image_urls')
        .ilike('product_name', searchPattern)
        .limit(3);

      if (kpData) {
        for (const row of kpData) {
          if (row.image_urls) {
            const split = row.image_urls.split(';');
            for (const u of split) {
              const trimmed = u.trim();
              if (trimmed.startsWith('http') && !urls.includes(trimmed)) {
                urls.push(trimmed);
              }
            }
          }
        }
      }

      // 2. Query kaladhar_media_index table
      if (urls.length < 5) {
        const { data: kmData } = await this.client
          .from('kaladhar_media_index')
          .select('media_url')
          .ilike('description', searchPattern)
          .limit(5);

        if (kmData) {
          for (const row of kmData) {
            if (row.media_url && row.media_url.startsWith('http') && !urls.includes(row.media_url)) {
              urls.push(row.media_url);
            }
          }
        }
      }

      return urls;
    } catch {
      return [];
    }
  }

  // ===================== MEDIA =====================

  public async createMedia(input: {
    productId: string;
    type: 'IMAGE' | 'VIDEO';
    storagePath: string;
    filename: string;
    mimeType: string;
    durationSeconds?: number | null;
    width?: number | null;
    height?: number | null;
    fileSizeBytes: number;
  }): Promise<MediaItem> {
    const { data, error } = await this.client
      .from('media')
      .insert({
        product_id: input.productId,
        type: input.type,
        storage_path: input.storagePath,
        filename: input.filename,
        mime_type: input.mimeType,
        duration_seconds: input.durationSeconds || null,
        width: input.width || null,
        height: input.height || null,
        file_size_bytes: input.fileSizeBytes,
        status: 'READY',
      })
      .select('*')
      .single();

    if (error) throw new Error(`Failed to create media record: ${error.message}`);
    return this.mapMedia(data);
  }

  public async getMediaByProductId(productId: string): Promise<MediaItem[]> {
    const { data, error } = await this.client
      .from('media')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to fetch media for product: ${error.message}`);
    return (data || []).map(this.mapMedia);
  }

  public async getMediaById(id: string): Promise<MediaItem | null> {
    const { data, error } = await this.client
      .from('media')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch media by id: ${error.message}`);
    return data ? this.mapMedia(data) : null;
  }

  public async deleteMedia(id: string): Promise<void> {
    const { error } = await this.client
      .from('media')
      .delete()
      .eq('id', id);

    if (error) throw new Error(`Failed to delete media record: ${error.message}`);
  }

  // ===================== PROCESSING JOBS =====================

  public async getActiveJobForProduct(productId: string): Promise<ProcessingJob | null> {
    const { data, error } = await this.client
      .from('processing_jobs')
      .select('*')
      .eq('product_id', productId)
      .in('status', ['PENDING', 'PROCESSING'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(`Failed to check active processing job: ${error.message}`);
    return data ? this.mapJob(data) : null;
  }

  public async createProcessingJob(productId: string): Promise<ProcessingJob> {
    const { data, error } = await this.client
      .from('processing_jobs')
      .insert({
        product_id: productId,
        status: 'PENDING',
        current_stage: 'QUEUED',
        progress: 0,
        retry_count: 0,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('A processing job is already active for this product (duplicate prevented)');
      }
      throw new Error(`Failed to create processing job: ${error.message}`);
    }

    return this.mapJob(data);
  }

  public async getJobById(jobId: string): Promise<ProcessingJob | null> {
    const { data, error } = await this.client
      .from('processing_jobs')
      .select('*')
      .eq('id', jobId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch job by id: ${error.message}`);
    return data ? this.mapJob(data) : null;
  }

  public async updateJobStageAndProgress(
    jobId: string,
    stage: string,
    progress: number,
    status?: string
  ): Promise<void> {
    const updates: any = {
      current_stage: stage,
      progress,
      updated_at: new Date().toISOString(),
    };
    if (status) updates.status = status;
    if (status === 'PROCESSING') updates.started_at = new Date().toISOString();

    const { error } = await this.client
      .from('processing_jobs')
      .update(updates)
      .eq('id', jobId);

    if (error) throw new Error(`Failed to update job stage: ${error.message}`);
  }

  public async failJob(
    jobId: string,
    errorCode: string,
    errorMessage: string,
    status: string = 'FAILED'
  ): Promise<void> {
    const { error } = await this.client
      .from('processing_jobs')
      .update({
        status,
        current_stage: status,
        error_code: errorCode,
        error_message: errorMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    if (error) throw new Error(`Failed to fail job: ${error.message}`);
  }

  public async completeJob(jobId: string): Promise<void> {
    const { error } = await this.client
      .from('processing_jobs')
      .update({
        status: 'COMPLETED',
        current_stage: 'ANALYSIS_COMPLETE',
        progress: 100,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId);

    if (error) throw new Error(`Failed to complete job: ${error.message}`);
  }

  // ===================== PHASE 2: CLIP ANALYSES =====================

  public async saveClipAnalysis(analysis: {
    productId: string;
    mediaId: string;
    jobId?: string | null;
    sharpness: number;
    blurScore: number;
    brightness: number;
    exposureScore: number;
    contrast: number;
    technicalScore: number;
    productVisible: boolean;
    productVisibilityScore: number;
    productProminenceScore: number;
    compositionScore: number;
    shotType: ShotType;
    showcaseSuitability: number;
    luxurySuitability: number;
    offerSuitability: number;
    confidence: number;
    reason: string | null;
    finalScore: number;
    rank?: number | null;
    representativeFrames: RepresentativeFrame[];
    frameCount: number;
    modelName: string;
    modelVersion?: string | null;
    inferenceDevice: string;
  }): Promise<ClipAnalysis> {
    const payload = {
      product_id: analysis.productId,
      media_id: analysis.mediaId,
      job_id: analysis.jobId || null,
      sharpness: analysis.sharpness,
      blur_score: analysis.blurScore,
      brightness: analysis.brightness,
      exposure_score: analysis.exposureScore,
      contrast: analysis.contrast,
      technical_score: analysis.technicalScore,
      product_visible: analysis.productVisible,
      product_visibility_score: analysis.productVisibilityScore,
      product_prominence_score: analysis.productProminenceScore,
      composition_score: analysis.compositionScore,
      shot_type: analysis.shotType,
      showcase_suitability: analysis.showcaseSuitability,
      luxury_suitability: analysis.luxurySuitability,
      offer_suitability: analysis.offerSuitability,
      confidence: analysis.confidence,
      reason: analysis.reason,
      final_score: analysis.finalScore,
      rank: analysis.rank || null,
      representative_frames: analysis.representativeFrames,
      frame_count: analysis.frameCount,
      model_name: analysis.modelName,
      model_version: analysis.modelVersion || '1.0',
      inference_device: analysis.inferenceDevice,
      updated_at: new Date().toISOString(),
    };

    const existing = await this.client
      .from('clip_analyses')
      .select('id')
      .eq('media_id', analysis.mediaId)
      .maybeSingle();

    let result;
    if (existing.data?.id) {
      result = await this.client
        .from('clip_analyses')
        .update(payload)
        .eq('id', existing.data.id)
        .select('*, media:media(*)')
        .single();
    } else {
      result = await this.client
        .from('clip_analyses')
        .insert(payload)
        .select('*, media:media(*)')
        .single();
    }

    if (result.error) throw new Error(`Failed to save clip analysis: ${result.error.message}`);
    return this.mapClipAnalysis(result.data);
  }

  public async updateClipRank(analysisId: string, rank: number): Promise<void> {
    const { error } = await this.client
      .from('clip_analyses')
      .update({ rank, updated_at: new Date().toISOString() })
      .eq('id', analysisId);

    if (error) throw new Error(`Failed to update clip rank: ${error.message}`);
  }

  public async getClipAnalysesByProductId(productId: string): Promise<ClipAnalysis[]> {
    const { data, error } = await this.client
      .from('clip_analyses')
      .select('*, media:media(*)')
      .eq('product_id', productId)
      .order('rank', { ascending: true, nullsFirst: false });

    if (error) throw new Error(`Failed to fetch clip analyses: ${error.message}`);
    return (data || []).map((row) => this.mapClipAnalysis(row));
  }

  public async deleteClipAnalysesForProduct(productId: string): Promise<void> {
    const { error } = await this.client
      .from('clip_analyses')
      .delete()
      .eq('product_id', productId);

    if (error) throw new Error(`Failed to delete clip analyses: ${error.message}`);
  }

  // ===================== PHASE 3: CREATIVE STRATEGIES =====================

  public async saveCreativeStrategy(strategy: CreativeStrategy): Promise<CreativeStrategy> {
    const existing = await this.client
      .from('creative_strategies')
      .select('id')
      .eq('product_id', strategy.productId)
      .eq('strategy_type', strategy.strategyType)
      .maybeSingle();

    let result;
    if (existing.data?.id) {
      result = await this.client
        .from('creative_strategies')
        .update({
          target_duration_seconds: strategy.targetDurationSeconds,
          clip_selections: strategy.clipSelections,
          text_overlays: strategy.textOverlays,
          transition_preset: strategy.transitionPreset,
          audio_preset: strategy.audioPreset,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.data.id)
        .select('*')
        .single();
    } else {
      result = await this.client
        .from('creative_strategies')
        .insert({
          id: strategy.id,
          product_id: strategy.productId,
          strategy_type: strategy.strategyType,
          target_duration_seconds: strategy.targetDurationSeconds,
          clip_selections: strategy.clipSelections,
          text_overlays: strategy.textOverlays,
          transition_preset: strategy.transitionPreset,
          audio_preset: strategy.audioPreset,
          updated_at: new Date().toISOString(),
        })
        .select('*')
        .single();
    }

    if (result.error) throw new Error(`Failed to save creative strategy: ${result.error.message}`);
    return this.mapCreativeStrategy(result.data);
  }

  public async getCreativeStrategiesByProductId(productId: string): Promise<CreativeStrategy[]> {
    const { data, error } = await this.client
      .from('creative_strategies')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to fetch creative strategies: ${error.message}`);
    return (data || []).map((row) => this.mapCreativeStrategy(row));
  }

  public async getCreativeStrategyByType(
    productId: string,
    strategyType: StrategyType
  ): Promise<CreativeStrategy | null> {
    const { data, error } = await this.client
      .from('creative_strategies')
      .select('*')
      .eq('product_id', productId)
      .eq('strategy_type', strategyType)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch strategy: ${error.message}`);
    return data ? this.mapCreativeStrategy(data) : null;
  }

  // ===================== PHASE 3: VIDEO GENERATIONS =====================

  public async getNextVideoGenerationVersion(
    productId: string,
    strategyType: StrategyType
  ): Promise<number> {
    const { data, error } = await this.client
      .from('video_generations')
      .select('version')
      .eq('product_id', productId)
      .eq('strategy_type', strategyType)
      .order('version', { ascending: false })
      .limit(1);

    if (error || !data || data.length === 0) return 1;
    return (data[0].version || 0) + 1;
  }

  public async createVideoGeneration(input: {
    productId: string;
    strategyId?: string | null;
    strategyType: StrategyType;
    version?: number;
  }): Promise<VideoGeneration> {
    const version =
      input.version ||
      (await this.getNextVideoGenerationVersion(input.productId, input.strategyType));

    const { data, error } = await this.client
      .from('video_generations')
      .insert({
        product_id: input.productId,
        strategy_id: input.strategyId || null,
        strategy_type: input.strategyType,
        status: 'PENDING',
        current_stage: 'STRATEGY_GENERATION',
        progress: 0,
        version,
      })
      .select('*, strategy:creative_strategies(*)')
      .single();

    if (error) throw new Error(`Failed to create video generation record: ${error.message}`);
    return this.mapVideoGeneration(data);
  }

  public async updateVideoGenerationStageAndProgress(
    id: string,
    stage: string,
    progress: number,
    status: VideoGenerationStatus = 'PROCESSING'
  ): Promise<void> {
    const { error } = await this.client
      .from('video_generations')
      .update({
        current_stage: stage,
        progress,
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(`Failed to update video generation progress: ${error.message}`);
  }

  public async completeVideoGeneration(
    id: string,
    data: {
      outputStoragePath: string;
      thumbnailStoragePath: string;
      durationSeconds: number;
      width: number;
      height: number;
      renderMetadata: RenderMetadata;
    }
  ): Promise<VideoGeneration> {
    const { data: updated, error } = await this.client
      .from('video_generations')
      .update({
        output_storage_path: data.outputStoragePath,
        thumbnail_storage_path: data.thumbnailStoragePath,
        duration_seconds: data.durationSeconds,
        width: data.width,
        height: data.height,
        render_metadata: data.renderMetadata,
        status: 'COMPLETED',
        current_stage: 'COMPLETED',
        progress: 100,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*, strategy:creative_strategies(*)')
      .single();

    if (error) throw new Error(`Failed to complete video generation: ${error.message}`);
    return this.mapVideoGeneration(updated);
  }

  public async failVideoGeneration(
    id: string,
    errorCode: string,
    errorMessage: string
  ): Promise<void> {
    const { error } = await this.client
      .from('video_generations')
      .update({
        status: 'FAILED',
        current_stage: 'FAILED',
        error_code: errorCode,
        error_message: errorMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw new Error(`Failed to fail video generation: ${error.message}`);
  }

  public async getVideoGenerationsByProductId(productId: string): Promise<VideoGeneration[]> {
    const { data, error } = await this.client
      .from('video_generations')
      .select('*, strategy:creative_strategies(*)')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch video generations: ${error.message}`);
    return (data || []).map((row) => this.mapVideoGeneration(row));
  }

  public async getVideoGenerationById(id: string): Promise<VideoGeneration | null> {
    const { data, error } = await this.client
      .from('video_generations')
      .select('*, strategy:creative_strategies(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch video generation by id: ${error.message}`);
    return data ? this.mapVideoGeneration(data) : null;
  }

  public async getLatestVideoGenerationsByProductId(productId: string): Promise<VideoGeneration[]> {
    const all = await this.getVideoGenerationsByProductId(productId);
    const map = new Map<StrategyType, VideoGeneration>();

    for (const item of all) {
      if (!map.has(item.strategyType)) {
        map.set(item.strategyType, item);
      }
    }
    return Array.from(map.values());
  }

  // ===================== MAPPERS =====================

  private mapProduct(row: any): Product {
    return {
      id: row.id,
      productName: row.product_name,
      category: row.category,
      price: typeof row.price === 'string' ? parseFloat(row.price) : row.price,
      offer: row.offer,
      description: row.description,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapMedia(row: any): MediaItem {
    return {
      id: row.id,
      productId: row.product_id,
      type: row.type,
      storagePath: row.storage_path,
      filename: row.filename,
      mimeType: row.mime_type,
      durationSeconds: row.duration_seconds !== null ? parseFloat(row.duration_seconds) : null,
      width: row.width,
      height: row.height,
      fileSizeBytes: parseInt(row.file_size_bytes, 10),
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapJob(row: any): ProcessingJob {
    return {
      id: row.id,
      productId: row.product_id,
      status: row.status,
      currentStage: row.current_stage,
      progress: row.progress,
      retryCount: row.retry_count,
      errorCode: row.error_code,
      errorMessage: row.error_message,
      createdAt: row.created_at,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      updatedAt: row.updated_at,
    };
  }

  private mapClipAnalysis(row: any): ClipAnalysis {
    return {
      id: row.id,
      productId: row.product_id,
      mediaId: row.media_id,
      jobId: row.job_id,
      sharpness: parseFloat(row.sharpness) || 0,
      blurScore: parseFloat(row.blur_score) || 0,
      brightness: parseFloat(row.brightness) || 0,
      exposureScore: parseFloat(row.exposure_score) || 0,
      contrast: parseFloat(row.contrast) || 0,
      technicalScore: parseFloat(row.technical_score) || 0,
      productVisible: row.product_visible,
      productVisibilityScore: parseFloat(row.product_visibility_score) || 0,
      productProminenceScore: parseFloat(row.product_prominence_score) || 0,
      compositionScore: parseFloat(row.composition_score) || 0,
      shotType: row.shot_type as ShotType,
      showcaseSuitability: parseFloat(row.showcase_suitability) || 0,
      luxurySuitability: parseFloat(row.luxury_suitability) || 0,
      offerSuitability: parseFloat(row.offer_suitability) || 0,
      confidence: parseFloat(row.confidence) || 0,
      reason: row.reason,
      finalScore: parseFloat(row.final_score) || 0,
      rank: row.rank !== null ? parseInt(row.rank, 10) : null,
      representativeFrames: row.representative_frames || [],
      frameCount: row.frame_count || 0,
      modelName: row.model_name,
      modelVersion: row.model_version,
      inferenceDevice: row.inference_device,
      media: row.media ? this.mapMedia(row.media) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapCreativeStrategy(row: any): CreativeStrategy {
    return {
      id: row.id,
      productId: row.product_id,
      strategyType: row.strategy_type as StrategyType,
      targetDurationSeconds: parseFloat(row.target_duration_seconds) || 15.0,
      clipSelections: row.clip_selections || [],
      textOverlays: row.text_overlays || [],
      transitionPreset: row.transition_preset || 'clean_cut',
      audioPreset: row.audio_preset || 'ambient_mix',
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapVideoGeneration(row: any): VideoGeneration {
    return {
      id: row.id,
      productId: row.product_id,
      strategyId: row.strategy_id,
      strategyType: row.strategy_type as StrategyType,
      status: row.status as VideoGenerationStatus,
      currentStage: row.current_stage,
      progress: row.progress || 0,
      outputStoragePath: row.output_storage_path,
      thumbnailStoragePath: row.thumbnail_storage_path,
      durationSeconds: row.duration_seconds !== null ? parseFloat(row.duration_seconds) : null,
      width: row.width || 1080,
      height: row.height || 1920,
      version: row.version || 1,
      renderMetadata: row.render_metadata || null,
      errorCode: row.error_code,
      errorMessage: row.error_message,
      strategy: row.strategy ? this.mapCreativeStrategy(row.strategy) : undefined,
      createdAt: row.created_at,
      completedAt: row.completed_at,
      updatedAt: row.updated_at,
    };
  }

  // ===================== PHASE 4: STATIC MARKETING CONTENT =====================

  public async saveGeneratedAsset(asset: {
    productId: string;
    assetType: MarketingAssetType;
    carouselSlideNumber?: number | null;
    carouselId?: string | null;
    storagePath: string;
    width: number;
    height: number;
    format: string;
    status?: 'READY' | 'FAILED';
  }): Promise<GeneratedMarketingAsset> {
    const payload = {
      product_id: asset.productId,
      asset_type: asset.assetType,
      carousel_slide_number: asset.carouselSlideNumber || null,
      carousel_id: asset.carouselId || null,
      storage_path: asset.storagePath,
      width: asset.width,
      height: asset.height,
      format: asset.format,
      status: asset.status || 'READY',
      updated_at: new Date().toISOString(),
    };

    // Check if matching record exists (e.g. single product post or banner for this product)
    let query = this.client
      .from('generated_marketing_assets')
      .select('id')
      .eq('product_id', asset.productId)
      .eq('asset_type', asset.assetType);

    if (asset.assetType === 'CAROUSEL_SLIDE' && asset.carouselSlideNumber) {
      query = query.eq('carousel_slide_number', asset.carouselSlideNumber);
    }

    const existing = await query.maybeSingle();

    let result;
    if (existing.data?.id) {
      result = await this.client
        .from('generated_marketing_assets')
        .update(payload)
        .eq('id', existing.data.id)
        .select('*')
        .single();
    } else {
      result = await this.client
        .from('generated_marketing_assets')
        .insert(payload)
        .select('*')
        .single();
    }

    if (result.error) throw new Error(`Failed to save generated asset: ${result.error.message}`);
    return this.mapGeneratedAsset(result.data);
  }

  public async getGeneratedAssetsByProductId(productId: string): Promise<GeneratedMarketingAsset[]> {
    const { data, error } = await this.client
      .from('generated_marketing_assets')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to fetch generated marketing assets: ${error.message}`);
    return (data || []).map((r) => this.mapGeneratedAsset(r));
  }

  public async getGeneratedAssetById(id: string): Promise<GeneratedMarketingAsset | null> {
    const { data, error } = await this.client
      .from('generated_marketing_assets')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch generated asset: ${error.message}`);
    return data ? this.mapGeneratedAsset(data) : null;
  }

  public async saveMarketingCopy(copy: MarketingCopy): Promise<MarketingCopy> {
    const existing = await this.client
      .from('marketing_copies')
      .select('id')
      .eq('product_id', copy.productId)
      .maybeSingle();

    const payload = {
      product_id: copy.productId,
      primary_caption: copy.primaryCaption,
      short_caption: copy.shortCaption,
      cta: copy.cta,
      hashtags: copy.hashtags,
      updated_at: new Date().toISOString(),
    };

    let result;
    if (existing.data?.id) {
      result = await this.client
        .from('marketing_copies')
        .update(payload)
        .eq('id', existing.data.id)
        .select('*')
        .single();
    } else {
      result = await this.client
        .from('marketing_copies')
        .insert({
          id: copy.id,
          ...payload,
        })
        .select('*')
        .single();
    }

    if (result.error) throw new Error(`Failed to save marketing copy: ${result.error.message}`);
    return this.mapMarketingCopy(result.data);
  }

  public async getMarketingCopyByProductId(productId: string): Promise<MarketingCopy | null> {
    const { data, error } = await this.client
      .from('marketing_copies')
      .select('*')
      .eq('product_id', productId)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch marketing copy: ${error.message}`);
    return data ? this.mapMarketingCopy(data) : null;
  }

  private mapGeneratedAsset(row: any): GeneratedMarketingAsset {
    return {
      id: row.id,
      productId: row.product_id,
      assetType: row.asset_type as MarketingAssetType,
      carouselSlideNumber: row.carousel_slide_number,
      carouselId: row.carousel_id,
      storagePath: row.storage_path,
      width: row.width,
      height: row.height,
      format: row.format,
      status: row.status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapMarketingCopy(row: any): MarketingCopy {
    return {
      id: row.id,
      productId: row.product_id,
      primaryCaption: row.primary_caption,
      shortCaption: row.short_caption,
      cta: row.cta,
      hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  // ===================== PHASE 5: QA & HUMAN APPROVAL =====================

  public async saveQaRun(run: Partial<QaRun>): Promise<QaRun> {
    const payload = {
      product_id: run.productId,
      asset_id: run.assetId,
      asset_type: run.assetType,
      version: run.version || 1,
      status: run.status || 'NEEDS_REVIEW',
      overall_score: run.overallScore || 0,
      component_scores: run.componentScores || {},
      ocr_result: run.ocrResult || {},
      fact_check_result: run.factCheckResult || {},
      technical_checks: run.technicalChecks || {},
      visual_checks: run.visualChecks || {},
      brand_checks: run.brandChecks || {},
      critical_failures: run.criticalFailures || [],
      warnings: run.warnings || [],
      updated_at: new Date().toISOString(),
    };

    let result;
    if (run.id) {
      result = await this.client
        .from('qa_runs')
        .update(payload)
        .eq('id', run.id)
        .select('*')
        .single();
    } else {
      result = await this.client
        .from('qa_runs')
        .insert({
          ...payload,
        })
        .select('*')
        .single();
    }

    if (result.error) throw new Error(`Failed to save QA run: ${result.error.message}`);
    return this.mapQaRun(result.data);
  }

  public async getQaRunsByProductId(productId: string): Promise<QaRun[]> {
    const { data, error } = await this.client
      .from('qa_runs')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch QA runs: ${error.message}`);
    return (data || []).map((r) => this.mapQaRun(r));
  }

  public async getLatestQaRunByAssetId(assetId: string): Promise<QaRun | null> {
    const { data, error } = await this.client
      .from('qa_runs')
      .select('*')
      .eq('asset_id', assetId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(`Failed to fetch latest QA run: ${error.message}`);
    return data ? this.mapQaRun(data) : null;
  }

  public async saveHumanReview(review: Partial<HumanReview>): Promise<HumanReview> {
    const { data, error } = await this.client
      .from('human_reviews')
      .insert({
        product_id: review.productId,
        asset_id: review.assetId,
        asset_type: review.assetType,
        qa_run_id: review.qaRunId || null,
        decision: review.decision,
        rejection_reason: review.rejectionReason || null,
        rejection_category: review.rejectionCategory || null,
        reviewer_notes: review.reviewerNotes || null,
        reviewed_by: review.reviewedBy || 'Product Reviewer',
      })
      .select('*')
      .single();

    if (error) throw new Error(`Failed to save human review: ${error.message}`);
    return this.mapHumanReview(data);
  }

  public async getHumanReviewsByProductId(productId: string): Promise<HumanReview[]> {
    const { data, error } = await this.client
      .from('human_reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch human reviews: ${error.message}`);
    return (data || []).map((r) => this.mapHumanReview(r));
  }

  public async getLatestReviewsByProductId(productId: string): Promise<Record<string, HumanReview>> {
    const all = await this.getHumanReviewsByProductId(productId);
    const map: Record<string, HumanReview> = {};
    for (const r of all) {
      if (!map[r.assetId]) {
        map[r.assetId] = r;
      }
    }
    return map;
  }

  private mapQaRun(row: any): QaRun {
    return {
      id: row.id,
      productId: row.product_id,
      assetId: row.asset_id,
      assetType: row.asset_type as QaAssetType,
      version: row.version || 1,
      status: row.status as QaStatus,
      overallScore: Number(row.overall_score || 0),
      componentScores: row.component_scores || {},
      ocrResult: row.ocr_result || {},
      factCheckResult: row.fact_check_result || {},
      technicalChecks: row.technical_checks || {},
      visualChecks: row.visual_checks || {},
      brandChecks: row.brand_checks || {},
      criticalFailures: Array.isArray(row.critical_failures) ? row.critical_failures : [],
      warnings: Array.isArray(row.warnings) ? row.warnings : [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private mapHumanReview(row: any): HumanReview {
    return {
      id: row.id,
      productId: row.product_id,
      assetId: row.asset_id,
      assetType: row.asset_type,
      qaRunId: row.qa_run_id,
      decision: row.decision as ReviewDecision,
      rejectionReason: row.rejection_reason,
      rejectionCategory: row.rejection_category,
      reviewerNotes: row.reviewer_notes,
      reviewedBy: row.reviewed_by || 'Product Reviewer',
      createdAt: row.created_at,
    };
  }
}

export const supabaseService = new SupabaseService();

