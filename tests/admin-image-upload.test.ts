import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAX_IMAGE_BYTES,
  checkUploadContentLength,
  detectImageType,
  sanitizeObjectSegment,
  validateImageFile,
} from '@/lib/admin/imageUpload';

function bytes(...parts: Array<number[] | string>): Uint8Array {
  const out: number[] = [];
  for (const part of parts) {
    if (typeof part === 'string') out.push(...Array.from(part, (char) => char.charCodeAt(0)));
    else out.push(...part);
  }
  while (out.length < 16) out.push(0);
  return new Uint8Array(out);
}

const SAMPLES = {
  jpeg: bytes([0xff, 0xd8, 0xff, 0xe0]),
  png: bytes([0x89], 'PNG', [0x0d, 0x0a, 0x1a, 0x0a]),
  gif: bytes('GIF89a'),
  webp: bytes('RIFF', [0, 0, 0, 0], 'WEBP'),
  avif: bytes([0, 0, 0, 0x1c], 'ftypavif'),
};

describe('detectImageType', () => {
  it('recognises the allowed formats by their magic bytes', () => {
    expect(detectImageType(SAMPLES.jpeg)).toMatchObject({ type: 'jpeg', mime: 'image/jpeg', extension: 'jpg' });
    expect(detectImageType(SAMPLES.png)).toMatchObject({ type: 'png', mime: 'image/png', extension: 'png' });
    expect(detectImageType(SAMPLES.gif)).toMatchObject({ type: 'gif', extension: 'gif' });
    expect(detectImageType(SAMPLES.webp)).toMatchObject({ type: 'webp', extension: 'webp' });
    expect(detectImageType(SAMPLES.avif)).toMatchObject({ type: 'avif', extension: 'avif' });
  });

  it('rejects SVG, HTML, other ISO-BMFF brands and short input', () => {
    expect(detectImageType(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(detectImageType(bytes('<!DOCTYPE html><html>'))).toBeNull();
    expect(detectImageType(bytes([0, 0, 0, 0x18], 'ftypmp42'))).toBeNull();
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
  });
});

describe('validateImageFile', () => {
  it('accepts a real image and ignores the browser-declared type and name', async () => {
    const file = new File([SAMPLES.png], 'kapak.exe', { type: 'application/x-msdownload' });
    const result = await validateImageFile(file);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.image.extension).toBe('png');
  });

  it('returns 415 for a disguised file, 413 when too large, 400 when missing or empty', async () => {
    const disguised = new File([bytes('<svg onload=alert(1)>')], 'x.png', { type: 'image/png' });
    expect(await validateImageFile(disguised)).toMatchObject({ ok: false, status: 415 });

    const large = new File([new Uint8Array(DEFAULT_MAX_IMAGE_BYTES + 1)], 'x.jpg');
    expect(await validateImageFile(large)).toMatchObject({ ok: false, status: 413 });

    expect(await validateImageFile(null)).toMatchObject({ ok: false, status: 400 });
    expect(await validateImageFile('text')).toMatchObject({ ok: false, status: 400 });
    expect(await validateImageFile(new File([], 'empty.png'))).toMatchObject({ ok: false, status: 400 });
  });
});

describe('checkUploadContentLength', () => {
  it('rejects a declared body far above the limit before reading it', () => {
    expect(checkUploadContentLength(new Headers({ 'content-length': String(50 * 1024 * 1024) }))).toBeTruthy();
    expect(checkUploadContentLength(new Headers({ 'content-length': String(DEFAULT_MAX_IMAGE_BYTES) }))).toBeNull();
    expect(checkUploadContentLength(new Headers())).toBeNull();
  });
});

describe('sanitizeObjectSegment', () => {
  it('keeps lowercase ASCII, digits and dashes only', () => {
    expect(sanitizeObjectSegment('../../Şehir Rehberi İzmir!', 'x')).toBe('sehir-rehberi-izmir');
    expect(sanitizeObjectSegment('', 'kapak')).toBe('kapak');
    expect(sanitizeObjectSegment('a'.repeat(100), 'x', 10)).toBe('aaaaaaaaaa');
  });
});
