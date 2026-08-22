import express from 'express';
import cors from 'cors';
import { config } from './config';
import { ProductController } from './controllers/productController';
import { MediaController } from './controllers/mediaController';
import { JobController } from './controllers/jobController';
import { AnalysisController } from './controllers/analysisController';
import { videoController } from './controllers/videoController';
import { marketingController } from './controllers/marketingController';
import { qaController } from './controllers/qaController';
import { HardwareDetector } from './services/hardware';
import { phase2Worker } from './worker';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// System info endpoint
app.get('/api/system/hardware', async (_req, res) => {
  try {
    const hw = await HardwareDetector.detect();
    res.json({ success: true, hardware: hw });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to detect hardware', message: err.message });
  }
});

// Products API routes
app.post(['/api/products', '/products'], ProductController.createProduct);
app.get(['/api/products', '/products'], ProductController.getProducts);
app.get(['/api/products/:id', '/products/:id'], ProductController.getProductById);

// Media API routes
app.post(['/api/products/:id/media', '/products/:id/media'], MediaController.uploadMedia);
app.delete(['/api/media/:id', '/media/:id'], MediaController.deleteMedia);
app.get(['/api/media/:id/stream', '/media/:id/stream'], MediaController.streamMedia);

// Processing Jobs API routes
app.post(['/api/products/:id/process', '/products/:id/process'], JobController.startProcessing);
app.get(['/api/jobs/:id', '/jobs/:id'], JobController.getJobById);

// Clip Analyses API routes
app.get(['/api/products/:id/analyses', '/products/:id/analyses'], AnalysisController.getProductAnalyses);

// Phase 3: Video Generation API routes
app.post(['/api/products/:id/generate-videos', '/products/:id/generate-videos'], videoController.generateAllVideos);
app.post(['/api/products/:id/generate/:strategyType', '/products/:id/generate/:strategyType'], videoController.generateSingleStrategy);
app.get(['/api/products/:id/generated-videos', '/products/:id/generated-videos'], videoController.getGeneratedVideos);
app.get(['/api/generated-videos/:id/stream', '/generated-videos/:id/stream'], videoController.streamGeneratedVideo);
app.get(['/api/generated-videos/:id/thumbnail', '/generated-videos/:id/thumbnail'], videoController.getThumbnail);

// Phase 4: Static Marketing Content API routes (Post, Banner, Carousel, Captions)
app.post(['/api/products/:id/generate-marketing-content', '/products/:id/generate-marketing-content'], marketingController.generateAllContent);
app.post(['/api/products/:id/generate-asset/:assetType', '/products/:id/generate-asset/:assetType'], marketingController.generateSingleAsset);
app.post(['/api/products/:id/generate-copy', '/products/:id/generate-copy'], marketingController.generateCopy);
app.get(['/api/products/:id/marketing-content', '/products/:id/marketing-content'], marketingController.getMarketingContent);
app.get(['/api/generated-assets/:id/stream', '/generated-assets/:id/stream'], marketingController.streamAsset);

// Phase 5: QA, Human Approval & Publish-Ready Gate
app.post(['/api/products/:id/qa/run', '/products/:id/qa/run'], qaController.runFullQa);
app.get(['/api/products/:id/qa/results', '/products/:id/qa/results'], qaController.getQaResults);
app.post(['/api/products/:id/qa/approve', '/products/:id/qa/approve'], qaController.approveAsset);
app.post(['/api/products/:id/qa/reject', '/products/:id/qa/reject'], qaController.rejectAsset);
app.post(['/api/products/:id/qa/regenerate', '/products/:id/qa/regenerate'], qaController.regenerateAsset);
app.get(['/api/products/:id/qa/publish-ready', '/products/:id/qa/publish-ready'], qaController.getPublishReadyStatus);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', phase: 'PHASE_5_QA_APPROVAL_GATE', timestamp: new Date().toISOString() });
});

// Global Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server Error]', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message || 'An unexpected error occurred',
  });
});

let server: any = null;

const isTestRunner = process.env.NODE_ENV === 'test' || 
  process.argv.some(arg => arg.includes('test') || arg.includes('manual_verification'));

if (!isTestRunner) {
  server = app.listen(config.port, async () => {
    console.log(`==================================================`);
    console.log(`  KALADHAR AI CONTENTFLOW — BACKEND SERVER`);
    console.log(`  Running on: http://localhost:${config.port}`);
    console.log(`  Supabase: Connected (${config.supabase.projectId})`);
    console.log(`  Storage: ${config.storage.dir}`);
    console.log(`  Phase: 2 — AI MEDIA ANALYSIS & CLIP INTELLIGENCE`);
    console.log(`==================================================`);

    // Start Phase 2 Worker
    phase2Worker.start(3000);
  });
}

export { app, server };
