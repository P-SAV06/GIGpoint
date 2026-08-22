import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';

export interface SavedFileInfo {
  storagePath: string;
  absolutePath: string;
  sizeBytes: number;
}

export class StorageService {
  private baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir = baseDir || config.storage.dir;
    this.ensureDirectoryExists(this.baseDir);
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Resolves a storagePath safely, preventing path traversal attacks.
   */
  public resolveSafePath(storagePath: string): string {
    // Sanitize path: replace backslashes, remove leading slashes and dot-dot
    const sanitized = path.normalize(storagePath).replace(/^(\.\.[\/\\])+/, '');
    const absolute = path.resolve(this.baseDir, sanitized);
    if (!absolute.startsWith(path.resolve(this.baseDir))) {
      throw new Error(`Access Denied: Path traversal detected for "${storagePath}"`);
    }
    return absolute;
  }

  /**
   * Streams content to a secure storage file without loading the entire payload in memory.
   */
  public async saveStream(
    readableStream: NodeJS.ReadableStream,
    subFolder: string,
    originalFilename: string,
    maxSize: number = config.storage.maxFileSizeBytes
  ): Promise<SavedFileInfo> {
    const safeSubFolder = subFolder.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = path.join(this.baseDir, safeSubFolder);
    this.ensureDirectoryExists(targetDir);

    const safeExt = path.extname(originalFilename).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const fileId = uuidv4();
    const storedFileName = `${fileId}${safeExt}`;
    const absolutePath = path.join(targetDir, storedFileName);
    const storagePath = path.join(safeSubFolder, storedFileName).replace(/\\/g, '/');

    return new Promise((resolve, reject) => {
      let sizeBytes = 0;
      let limitExceeded = false;
      const writeStream = fs.createWriteStream(absolutePath);

      readableStream.on('data', (chunk: Buffer) => {
        sizeBytes += chunk.length;
        if (sizeBytes > maxSize) {
          limitExceeded = true;
          readableStream.pause();
          writeStream.destroy();
          // Clean up partial file
          if (fs.existsSync(absolutePath)) {
            fs.unlinkSync(absolutePath);
          }
          reject(new Error(`File size exceeds maximum allowed limit of ${maxSize} bytes`));
        }
      });

      readableStream.on('error', (err) => {
        writeStream.destroy();
        if (fs.existsSync(absolutePath)) {
          fs.unlinkSync(absolutePath);
        }
        reject(err);
      });

      writeStream.on('error', (err) => {
        if (fs.existsSync(absolutePath)) {
          fs.unlinkSync(absolutePath);
        }
        reject(err);
      });

      writeStream.on('finish', () => {
        if (!limitExceeded) {
          resolve({
            storagePath,
            absolutePath,
            sizeBytes,
          });
        }
      });

      readableStream.pipe(writeStream);
    });
  }

  /**
   * Deletes a file from storage.
   */
  public async delete(storagePath: string): Promise<boolean> {
    const absolutePath = this.resolveSafePath(storagePath);
    if (fs.existsSync(absolutePath)) {
      await fs.promises.unlink(absolutePath);
      return true;
    }
    return false;
  }

  /**
   * Checks if a file exists in storage.
   */
  public exists(storagePath: string): boolean {
    try {
      const absolutePath = this.resolveSafePath(storagePath);
      return fs.existsSync(absolutePath);
    } catch {
      return false;
    }
  }

  /**
   * Returns a readable stream for a stored file, optionally with range for video streaming.
   */
  public getReadStream(storagePath: string, range?: { start?: number; end?: number }): fs.ReadStream {
    const absolutePath = this.resolveSafePath(storagePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`File not found: ${storagePath}`);
    }
    return fs.createReadStream(absolutePath, range);
  }

  /**
   * Returns file stats.
   */
  public async getFileStat(storagePath: string): Promise<fs.Stats> {
    const absolutePath = this.resolveSafePath(storagePath);
    return fs.promises.stat(absolutePath);
  }

  public getAbsolutePath(storagePath: string): string {
    return this.resolveSafePath(storagePath);
  }
}

export const storageService = new StorageService();
