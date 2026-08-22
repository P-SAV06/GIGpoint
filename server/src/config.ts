import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Ensure FFmpeg and FFprobe are on PATH
const possibleFfmpegDirs = [
  'C:\\Users\\varma\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0-full_build\\bin',
  'C:\\Program Files\\ffmpeg\\bin',
  'C:\\ffmpeg\\bin',
];

for (const dir of possibleFfmpegDirs) {
  if (fs.existsSync(dir) && !process.env.PATH?.includes(dir)) {
    process.env.PATH = `${dir};${process.env.PATH || ''}`;
    break;
  }
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  supabase: {
    url: process.env.SUPABASE_URL || 'https://xgwvyyjpaubnutxmsdmr.supabase.co',
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    projectId: process.env.SUPABASE_PROJECT_ID || 'xgwvyyjpaubnutxmsdmr',
  },
  storage: {
    dir: path.resolve(process.cwd(), process.env.STORAGE_DIR || './storage'),
    maxFileSizeBytes: parseInt(process.env.MAX_FILE_SIZE_BYTES || '524288000', 10), // 500 MB
  },
};

