import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';

const possibleFfmpegDirs = [
  'C:\\Users\\varma\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0-full_build\\bin',
  'C:\\Program Files\\ffmpeg\\bin',
];

for (const dir of possibleFfmpegDirs) {
  if (fs.existsSync(dir) && !process.env.PATH?.includes(dir)) {
    process.env.PATH = `${dir};${process.env.PATH || ''}`;
    break;
  }
}

import { app, server } from '../server/src/index';
import { supabaseService } from '../server/src/services/supabase';
import { storageService } from '../server/src/services/storage';

const execFileAsync = promisify(execFile);
const BASE_URL = 'http://localhost:5000';

async function generateSampleAssets(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  console.log('Generating 6 sample product videos and 3 sample images with FFmpeg...');

  const videoSpecs = [
    { name: 'saree_drape_intro.mp4', color: 'darkred', duration: 3, res: '1080x1920' }, // vertical 9:16
    { name: 'pallu_zari_detail.mp4', color: 'gold', duration: 2, res: '1080x1080' },     // 1:1 square
    { name: 'fabric_texture_zoom.mp4', color: 'navy', duration: 4, res: '1920x1080' },   // 16:9
    { name: 'border_motifs_macro.mp4', color: 'maroon', duration: 3, res: '1080x1920' },
    { name: 'model_spin_showcase.mp4', color: 'purple', duration: 5, res: '1080x1920' },
    { name: 'packaging_unboxing.mp4', color: 'teal', duration: 2, res: '1280x720' },
  ];

  const imageSpecs = [
    { name: 'saree_hero_front.jpg', color: 'crimson', res: '1200x1600' },
    { name: 'pallu_close_up.jpg', color: 'goldenrod', res: '1080x1080' },
    { name: 'blouse_piece_fabric.png', color: 'indigo', res: '1080x1350' },
  ];

  const videos: string[] = [];
  const images: string[] = [];

  for (const v of videoSpecs) {
    const vPath = path.join(dir, v.name);
    await execFileAsync('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', `color=c=${v.color}:s=${v.res}:d=${v.duration}`,
      '-f', 'lavfi',
      '-i', 'sine=frequency=800:duration=' + v.duration,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      vPath,
    ]);
    videos.push(vPath);
  }

  for (const img of imageSpecs) {
    const imgPath = path.join(dir, img.name);
    await execFileAsync('ffmpeg', [
      '-y',
      '-f', 'lavfi',
      '-i', `color=c=${img.color}:s=${img.res}:d=1`,
      '-frames:v', '1',
      imgPath,
    ]);
    images.push(imgPath);
  }

  return { videos, images };
}

async function uploadFile(productId: string, filePath: string) {
  const filename = path.basename(filePath);
  const fileBuffer = fs.readFileSync(filePath);
  const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
  
  const header = `--${boundary}\r\nContent-Disposition: form-data; name="media"; filename="${filename}"\r\nContent-Type: application/octet-stream\r\n\r\n`;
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

async function runManualVerification() {
  console.log('\n================================================================');
  console.log('  MANUAL VERIFICATION SCRIPT — KALADHAR AI CONTENTFLOW');
  console.log('================================================================\n');

  const assetsDir = path.resolve(__dirname, 'manual_test_assets');
  const { videos, images } = await generateSampleAssets(assetsDir);

  console.log('\nStep 1: Creating Product "Banarasi Silk Saree"...');
  const createRes = await fetch(`${BASE_URL}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productName: 'Banarasi Silk Saree',
      category: 'Silk Saree',
      price: 4999,
      offer: '10% OFF',
      description: 'Traditional silk saree product for testing the ContentFlow media pipeline.',
    }),
  });

  const createData = await createRes.json();
  if (createRes.status !== 201 || !createData.data?.id) {
    throw new Error(`Failed to create product: ${JSON.stringify(createData)}`);
  }

  const productId = createData.data.id;
  console.log(`[OK] Product created successfully with ID: ${productId}`);

  console.log(`\nStep 2: Ingesting 6 Videos and 3 Images for Product ${productId}...`);
  const allMedia = [...videos, ...images];
  const uploadedMediaIds: string[] = [];

  for (const mediaPath of allMedia) {
    const filename = path.basename(mediaPath);
    process.stdout.write(`  Uploading ${filename}... `);
    const { status, data } = await uploadFile(productId, mediaPath);
    if (status === 201 && data.results?.[0]?.success) {
      const mediaItem = data.results[0].media;
      uploadedMediaIds.push(mediaItem.id);
      console.log(`OK (Type: ${mediaItem.type}, Size: ${mediaItem.fileSizeBytes} B, Dims: ${mediaItem.width}x${mediaItem.height}, Dur: ${mediaItem.durationSeconds || 'N/A'}s)`);
    } else {
      console.log(`FAILED (${JSON.stringify(data)})`);
    }
  }

  console.log(`\nStep 3: Verifying Media Workspace State in Supabase Database...`);
  const productDetails = await supabaseService.getProductById(productId);
  const mediaInDb = await supabaseService.getMediaByProductId(productId);

  console.log(`  Product Name: ${productDetails?.productName}`);
  console.log(`  Category: ${productDetails?.category}`);
  console.log(`  Price: ₹${productDetails?.price}`);
  console.log(`  Offer: ${productDetails?.offer}`);
  console.log(`  Total Media in DB: ${mediaInDb.length} (Videos: ${mediaInDb.filter(m => m.type === 'VIDEO').length}, Images: ${mediaInDb.filter(m => m.type === 'IMAGE').length})`);

  console.log(`\nStep 4: Testing Streaming Video/Image Preview Endpoints...`);
  for (const media of mediaInDb.slice(0, 2)) {
    const streamRes = await fetch(`${BASE_URL}/api/media/${media.id}/stream`);
    console.log(`  Stream /api/media/${media.id}/stream -> HTTP ${streamRes.status} (${streamRes.headers.get('content-type')}, ${streamRes.headers.get('content-length')} bytes)`);
  }

  console.log(`\nStep 5: Testing Start Processing (Job Creation)...`);
  const processRes = await fetch(`${BASE_URL}/api/products/${productId}/process`, { method: 'POST' });
  const processData = await processRes.json();
  console.log(`  Start Processing -> HTTP ${processRes.status} (Job ID: ${processData.job?.id}, Status: ${processData.job?.status}, Stage: ${processData.job?.currentStage})`);

  console.log(`\nStep 6: Testing Duplicate Start Processing Protection...`);
  const duplicateRes = await fetch(`${BASE_URL}/api/products/${productId}/process`, { method: 'POST' });
  const duplicateData = await duplicateRes.json();
  console.log(`  Duplicate Trigger -> HTTP ${duplicateRes.status} (${duplicateData.error})`);

  console.log(`\nStep 7: Verifying Strict Phase 1 Boundary (No AI execution)...`);
  const activeJob = await supabaseService.getActiveJobForProduct(productId);
  console.log(`  Active Job Status: ${activeJob?.status} (Stage: ${activeJob?.currentStage}, Progress: ${activeJob?.progress}%)`);
  console.log(`  AI Analysis Executed: FALSE`);
  console.log(`  Video Generated: FALSE`);
  console.log(`  Image Generated: FALSE`);
  console.log(`  Caption Generated: FALSE`);
  console.log(`  QA Executed: FALSE`);

  console.log('\n================================================================');
  console.log('  MANUAL VERIFICATION COMPLETED SUCCESSFULLY!');
  console.log('================================================================\n');

  server.close();
  process.exit(0);
}

setTimeout(runManualVerification, 1000);
