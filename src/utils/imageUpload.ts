/**
 * Upload processing: big files are accepted, processed in the browser,
 * then hosted — never rejected just for being large.
 *
 * Images (up to 25MB in): downscaled (max side 1600 hero/spotlight,
 * 1200 elsewhere), encoded WebP q0.82 stepping down until <400KB
 * (JPEG fallback), then POSTed to the upload endpoint which stores it
 * on Urban Cloud (or /api/media fallback) and returns a hosted URL.
 *
 * Documents (up to 15MB): sent as-is; files too big for one serverless
 * request body (~4.5MB platform limit) are split into base64 chunks the
 * server reassembles before hosting.
 */

export const IMAGE_INPUT_MAX_BYTES = 25 * 1024 * 1024;
export const DOCUMENT_INPUT_MAX_BYTES = 15 * 1024 * 1024;
const IMAGE_TARGET_CHARS = Math.round(400_000 * 1.37);
/** Base64 chars per chunk request — safely under the ~4.5MB body limit. */
const CHUNK_CHARS = 1_800_000;
/** Single-request data URL ceiling (base64 chars). */
const SINGLE_REQUEST_CHARS = 3_600_000;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('File read failed.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed.'));
    img.src = src;
  });
}

/**
 * Process an image file into a compact data URL: downscale + WebP/JPEG
 * encode with quality/dimension step-down until under the target size.
 * SVG (vector) and small GIFs (animation) pass through untouched.
 */
export async function processImageToDataUrl(file: File, maxSide = 1200): Promise<string> {
  if (file.size > IMAGE_INPUT_MAX_BYTES) {
    throw new Error('Image is over 25 MB — please use a smaller file.');
  }
  if (file.type === 'image/svg+xml') {
    if (file.size > 3_000_000) throw new Error('SVG is over 3 MB — please optimize it first.');
    return readAsDataUrl(file);
  }
  if (file.type === 'image/gif' && file.size <= 3_000_000) {
    return readAsDataUrl(file);
  }
  const sourceUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(sourceUrl);
    let side = maxSide;
    let smallest = '';
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const scale = Math.min(1, side / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.72, 0.62, 0.52]) {
        let out = canvas.toDataURL('image/webp', quality);
        if (!out.startsWith('data:image/webp')) out = canvas.toDataURL('image/jpeg', quality);
        if (!smallest || out.length < smallest.length) smallest = out;
        if (out.length <= IMAGE_TARGET_CHARS) return out;
      }
      side = Math.round(side * 0.75);
    }
    if (smallest) return smallest;
    throw new Error('Image processing failed.');
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

/** Back-compat name used by older call sites. */
export const fileToDataUrl = processImageToDataUrl;

async function postJson(
  endpoint: string,
  body: unknown,
): Promise<{ ok?: boolean; url?: string; error?: string } | null> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  return (await res.json().catch(() => null)) as {
    ok?: boolean;
    url?: string;
    error?: string;
  } | null;
}

/** Send a data URL to the upload endpoint, chunking when too large for one request. */
export async function uploadDataUrlHosted(
  dataUrl: string,
  endpoint: string,
  name?: string,
): Promise<string> {
  if (dataUrl.length <= SINGLE_REQUEST_CHARS) {
    const json = await postJson(endpoint, { dataUrl, name });
    if (json?.ok && json.url) return json.url;
    throw new Error(json?.error || 'Upload failed.');
  }
  const comma = dataUrl.indexOf(',');
  const header = dataUrl.slice(0, comma + 1);
  const base64 = dataUrl.slice(comma + 1);
  const total = Math.ceil(base64.length / CHUNK_CHARS);
  const uploadId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `up-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  for (let index = 0; index < total; index += 1) {
    const json = await postJson(`${endpoint}/chunk`, {
      uploadId,
      index,
      total,
      header,
      name,
      data: base64.slice(index * CHUNK_CHARS, (index + 1) * CHUNK_CHARS),
    });
    if (!json?.ok) throw new Error(json?.error || 'Upload failed.');
    if (index === total - 1) {
      if (json.url) return json.url;
      throw new Error('Upload finished without a URL.');
    }
  }
  throw new Error('Upload failed.');
}

export interface UploadOptions {
  maxSide?: number;
  endpoint?: string;
}

/**
 * Process (images) and host any supported file, returning its hosted URL.
 * Images: 25MB in, compressed small. Documents: 15MB in, chunked if needed.
 */
export async function uploadHostedFile(file: File, options: UploadOptions = {}): Promise<string> {
  const endpoint = options.endpoint || '/api/admin/upload';
  if (file.type.startsWith('image/')) {
    const dataUrl = await processImageToDataUrl(file, options.maxSide ?? 1200);
    try {
      return await uploadDataUrlHosted(dataUrl, endpoint, file.name);
    } catch {
      // Never lose a processed image: the compact data URL still works
      // (bootstrap rewrites it to /api/media/<hash> at serve time).
      if (dataUrl.length <= SINGLE_REQUEST_CHARS) return dataUrl;
      throw new Error('Image upload failed — please try again.');
    }
  }
  if (file.size > DOCUMENT_INPUT_MAX_BYTES) {
    throw new Error('File is over 15 MB — please use a smaller file.');
  }
  const dataUrl = await readAsDataUrl(file);
  return uploadDataUrlHosted(dataUrl, endpoint, file.name);
}

/** Admin image upload (existing call sites). */
export async function uploadImageFile(file: File, maxSide = 1200): Promise<string> {
  return uploadHostedFile(file, { maxSide, endpoint: '/api/admin/upload' });
}
