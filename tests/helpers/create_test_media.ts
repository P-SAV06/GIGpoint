import fs from 'fs';
import path from 'path';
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

const execFileAsync = promisify(execFile);

export async function createTestMediaFixtures(targetDir: string) {
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // 1. Valid PNG Image
  const validPngPath = path.join(targetDir, 'test_image.png');
  // Minimal valid 1x1 PNG
  const pngBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  fs.writeFileSync(validPngPath, pngBuffer);

  // 2. Valid JPEG Image (Generate with FFmpeg)
  const validJpgPath = path.join(targetDir, 'test_image.jpg');
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', 'color=c=purple:s=640x480:d=1',
    '-frames:v', '1',
    validJpgPath,
  ]);

  // 3. Valid MP4 Video (Generate 2-second synthetic video with test tone)
  const validMp4Path = path.join(targetDir, 'test_video.mp4');
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', 'testsrc=duration=2:size=1280x720:rate=30',
    '-f', 'lavfi',
    '-i', 'sine=frequency=1000:duration=2',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    validMp4Path,
  ]);

  // 4. Content mismatch / spoofed extension (Text file named test_fake.mp4)
  const fakeVideoPath = path.join(targetDir, 'fake_video.mp4');
  fs.writeFileSync(fakeVideoPath, 'This is plain text pretending to be an mp4 video file.');

  // 5. Corrupted video file (Valid header followed by random garbage bytes)
  const corruptVideoPath = path.join(targetDir, 'corrupt_video.mp4');
  const corruptBuffer = Buffer.alloc(1024, 0xff);
  fs.writeFileSync(corruptVideoPath, corruptBuffer);

  return {
    validPngPath,
    validJpgPath,
    validMp4Path,
    fakeVideoPath,
    corruptVideoPath,
  };
}
