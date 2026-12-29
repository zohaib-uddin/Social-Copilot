import { NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No media file provided in the request form-data.' },
        { status: 400 }
      );
    }

    // Fix 6: File Type and Size Validation
    const contentType = file.type;
    const isImage = contentType.startsWith('image/');
    const isVideo = contentType.startsWith('video/');

    if (!isImage && !isVideo) {
      return NextResponse.json(
        { success: false, error: 'Invalid file type. Only image/* and video/* files are allowed.' },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid file size. Uploaded file is empty.' },
        { status: 400 }
      );
    }

    const MAX_SIZE = 500 * 1024 * 1024; // 500MB Limit
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: 'Payload too large. Max allowed size is 500MB.' },
        { status: 400 }
      );
    }

    // Fix 4: Directory Creation
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    if (!existsSync(uploadDir)) {
      await fs.mkdir(uploadDir, { recursive: true });
    }

    // Fix 2: Unique filename generation: timestamp-randomstring-originalname.ext
    const sanitizedOriginalName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const randomHex = crypto.randomBytes(4).toString('hex');
    const finalFileName = `${Date.now()}-${randomHex}-${sanitizedOriginalName}`;
    const filePath = path.join(uploadDir, finalFileName);

    // Convert file to Buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await fs.writeFile(filePath, buffer);

    console.log(`[Backup Upload API Success] Saved file to disk at: ${filePath}`);

    const urlPath = `/uploads/${finalFileName}`;

    // Fix 7: Success format including backward compatibility for front-end mediaAsset fields
    return NextResponse.json(
      {
        success: true,
        url: urlPath,
        fileId: finalFileName,
        thumbnail: urlPath,
        mediaAsset: {
          id: finalFileName,
          url: urlPath,
          publicId: finalFileName,
        }
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (err: any) {
    console.error('[Fallback Media Upload API Failure]:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Server-side media upload operation failed.'
      },
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
}
