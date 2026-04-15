import crypto from 'crypto';
import fs from 'fs';
import { promisify } from 'util';
import sharp from 'sharp';

const readFile = promisify(fs.readFile);

export class HashService {
  static async generateImageHash(filePath: string): Promise<string> {
    try {
      const buffer = await sharp(filePath)
        .resize(8, 8, { fit: 'fill' })
        .grayscale()
        .raw()
        .toBuffer();

      let total = 0;
      for (let i = 0; i < buffer.length; i++) {
        total += buffer[i];
      }
      const avg = total / buffer.length;

      let hash = '';
      for (let i = 0; i < buffer.length; i++) {
        hash += buffer[i] > avg ? '1' : '0';
      }

      return hash;
    } catch (error) {
      console.error('Hash generation error:', error);
      const fileBuffer = await readFile(filePath);
      return crypto.createHash('md5').update(fileBuffer).digest('hex');
    }
  }

  static calculateSimilarity(hash1: string, hash2: string): number {
    if (hash1.length !== hash2.length) return 0;

    let matches = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] === hash2[i]) matches++;
    }

    return (matches / hash1.length) * 100;
  }

  static async isDuplicate(
    newHash: string,
    existingHashes: string[],
    threshold: number = 90
  ): Promise<{ isDuplicate: boolean; similarity: number; matchedHash?: string }> {
    let maxSimilarity = 0;
    let matchedHash;

    for (const existingHash of existingHashes) {
      const similarity = this.calculateSimilarity(newHash, existingHash);
      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
        matchedHash = existingHash;
      }
    }

    return {
      isDuplicate: maxSimilarity >= threshold,
      similarity: Math.round(maxSimilarity),
      matchedHash
    };
  }
}