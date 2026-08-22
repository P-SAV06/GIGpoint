import path from 'path';
import fs from 'fs';
import { supabaseService } from '../../server/src/services/supabase';
import { createTestMediaFixtures } from './create_test_media';

const BASE_URL = 'http://localhost:5000';

async function uploadFile(productId: string, filePath: string, filename: string) {
  const fileBuffer = fs.readFileSync(filePath);
  const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
  
  const header = `--${boundary}\r\nContent-Disposition: form-data; name="media"; filename="${filename}"\r\nContent-Type: video/mp4\r\n\r\n`;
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

  return await res.json();
}

async function main() {
  const products = await supabaseService.getProducts();
  const saree = products.find((p) => p.productName.includes('Banarasi Silk Saree'));
  if (!saree) throw new Error('Saree product not found');

  const fixturesDir = path.resolve('tests/fixtures');
  const fixtures = await createTestMediaFixtures(fixturesDir);

  const videoNames = [
    'saree_pallu_closeup.mp4',
    'saree_drape_model.mp4',
    'saree_border_texture.mp4',
    'saree_zari_shimmer.mp4',
    'saree_full_view.mp4',
    'saree_slow_motion.mp4',
  ];

  console.log(`Ingesting ${videoNames.length} real video assets for "${saree.productName}"...`);
  for (const name of videoNames) {
    const res = await uploadFile(saree.id, fixtures.validMp4Path, name);
    console.log(`  Uploaded ${name} -> Media ID: ${res.results[0]?.media?.id}`);
  }
  console.log('Ingestion complete!');
}

main().catch(console.error);
