import { NextRequest, NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Sert les fichiers HLS (*.m3u8 et *.ts) générés par FFmpeg.
 * Accessible via /api/stream/<sessionId>/stream.m3u8
 *                   /api/stream/<sessionId>/seg001.ts
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  const filePath = path.join(process.cwd(), 'public', 'streams', ...segments);

  // Sécurité : rester dans le dossier streams
  const streamsRoot = path.join(process.cwd(), 'public', 'streams');
  if (!filePath.startsWith(streamsRoot)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  if (!fs.existsSync(filePath)) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const ext = path.extname(filePath);
  const contentType =
    ext === '.m3u8' ? 'application/vnd.apple.mpegurl' :
    ext === '.ts'   ? 'video/MP2T' :
    'application/octet-stream';

  const fileBuffer = fs.readFileSync(filePath);

  return new NextResponse(fileBuffer, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, no-store',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
