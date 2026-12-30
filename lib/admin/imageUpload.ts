/**
 * Image upload validation for admin / author uploads. The type is detected from the file's magic
 * bytes, never from the browser-sent `File.type` or the file name, and the stored object gets an
 * extension derived from the detected type.
 */

export type DetectedImageType = 'jpeg' | 'png' | 'webp' | 'avif' | 'gif';

export interface DetectedImage {
  type: DetectedImageType;
  mime: string;
  extension: string;
}

const IMAGE_INFO: Record<DetectedImageType, { mime: string; extension: string }> = {
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  png: { mime: 'image/png', extension: 'png' },
  webp: { mime: 'image/webp', extension: 'webp' },
  avif: { mime: 'image/avif', extension: 'avif' },
  gif: { mime: 'image/gif', extension: 'gif' },
};

export const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Multipart overhead allowed on top of the file size when checking Content-Length. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

export const IMAGE_UPLOAD_MESSAGES = {
  missingFile: 'Yüklenecek görsel seçilmedi.',
  tooLarge: (maxBytes: number) => `Görsel en fazla ${Math.round(maxBytes / (1024 * 1024))} MB olabilir.`,
  empty: 'Görsel dosyası boş.',
  unsupported: 'Yalnızca JPG, PNG, WEBP, AVIF veya GIF görsel yüklenebilir.',
} as const;

function ascii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.length < start + length) return '';
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** Detects JPEG, PNG, WEBP, AVIF and GIF from the first bytes; null for anything else. */
export function detectImageType(input: ArrayBuffer | Uint8Array): DetectedImage | null {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (bytes.length < 12) return null;

  let type: DetectedImageType | null = null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) type = 'jpeg';
  else if (
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 3) === 'PNG' &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) type = 'png';
  else if (ascii(bytes, 0, 6) === 'GIF87a' || ascii(bytes, 0, 6) === 'GIF89a') type = 'gif';
  else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') type = 'webp';
  else if (ascii(bytes, 4, 4) === 'ftyp') {
    const brand = ascii(bytes, 8, 4);
    if (brand === 'avif' || brand === 'avis') type = 'avif';
  }

  return type ? { type, ...IMAGE_INFO[type] } : null;
}

/**
 * Rejects a request whose declared Content-Length already exceeds the limit, before the body is
 * buffered. Returns an error message or null.
 */
export function checkUploadContentLength(
  headers: { get(name: string): string | null },
  maxBytes: number = DEFAULT_MAX_IMAGE_BYTES,
): string | null {
  const declared = Number.parseInt(headers.get('content-length') || '', 10);
  if (Number.isFinite(declared) && declared > maxBytes + MULTIPART_OVERHEAD_BYTES) {
    return IMAGE_UPLOAD_MESSAGES.tooLarge(maxBytes);
  }
  return null;
}

/** Safe object-name segment: lowercase ASCII letters, digits and dashes only. */
export function sanitizeObjectSegment(value: unknown, fallback: string, maxLength = 60): string {
  const safe = String(value ?? '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
  return safe || fallback;
}

export type ImageValidationResult =
  | { ok: true; bytes: ArrayBuffer; image: DetectedImage }
  | { ok: false; status: number; error: string };

/** Validates a multipart `File`: present, non-empty, within the limit, and a real image. */
export async function validateImageFile(
  file: FormDataEntryValue | null,
  maxBytes: number = DEFAULT_MAX_IMAGE_BYTES,
): Promise<ImageValidationResult> {
  if (!file || typeof file === 'string') return { ok: false, status: 400, error: IMAGE_UPLOAD_MESSAGES.missingFile };
  if (file.size < 1) return { ok: false, status: 400, error: IMAGE_UPLOAD_MESSAGES.empty };
  if (file.size > maxBytes) return { ok: false, status: 413, error: IMAGE_UPLOAD_MESSAGES.tooLarge(maxBytes) };

  const bytes = await file.arrayBuffer();
  const image = detectImageType(bytes);
  if (!image) return { ok: false, status: 415, error: IMAGE_UPLOAD_MESSAGES.unsupported };
  return { ok: true, bytes, image };
}
