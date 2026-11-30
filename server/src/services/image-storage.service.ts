import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface ImageStorage {
  saveImage(file: Express.Multer.File, listingId: string): Promise<string>;
  deleteImage(imageUrl: string): Promise<void>;
}

export class LocalImageStorage implements ImageStorage {
  private baseUploadDir: string;

  constructor(baseUploadDir?: string) {
    this.baseUploadDir = baseUploadDir || path.resolve(process.cwd(), 'uploads', 'listings');
  }

  /**
   * Validates file signature (magic bytes) to guarantee the file is genuinely JPG, PNG, or WebP.
   */
  private validateMagicBytes(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
    if (buffer.length < 12) return null;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'jpg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'png';
    }

    // WebP: RIFF ... WEBP
    const isRiff = buffer.toString('utf8', 0, 4) === 'RIFF';
    const isWebp = buffer.toString('utf8', 8, 12) === 'WEBP';
    if (isRiff && isWebp) {
      return 'webp';
    }

    return null;
  }

  async saveImage(file: Express.Multer.File, listingId: string): Promise<string> {
    // 1. Enforce file size limit (5MB)
    const MAX_SIZE_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      throw new Error('Image file exceeds the 5MB maximum allowed size');
    }

    // 2. Magic bytes validation
    const verifiedFormat = this.validateMagicBytes(file.buffer);
    if (!verifiedFormat) {
      throw new Error(
        'Invalid image file format. Only verified JPEG, PNG, and WebP images are permitted.'
      );
    }

    // 3. Sanitized folder path to avoid path traversal
    const safeListingId = listingId.replace(/[^a-zA-Z0-9_-]/g, '');
    const targetDir = path.join(this.baseUploadDir, safeListingId);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // 4. Generate random filename
    const uniqueFilename = `${crypto.randomUUID()}.${verifiedFormat}`;
    const targetFilePath = path.join(targetDir, uniqueFilename);

    // 5. Write to disk
    await fs.promises.writeFile(targetFilePath, file.buffer);

    // 6. Return accessible static URL path
    return `/uploads/listings/${safeListingId}/${uniqueFilename}`;
  }

  async deleteImage(imageUrl: string): Promise<void> {
    if (!imageUrl.startsWith('/uploads/listings/')) return;

    const relativePath = imageUrl.replace(/^\/uploads\/listings\//, '');
    const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, '');
    const absolutePath = path.join(this.baseUploadDir, safePath);

    if (fs.existsSync(absolutePath)) {
      try {
        await fs.promises.unlink(absolutePath);
      } catch {
        // Silently handle unlink error
      }
    }
  }
}

export const imageStorage = new LocalImageStorage();
