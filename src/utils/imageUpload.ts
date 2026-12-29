/**
 * Downscale an uploaded image in the browser and return a compact data URL,
 * so admin image uploads stay small enough for JSON storage.
 */
export function fileToDataUrl(file: File, maxSide = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Image read failed.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image load failed.'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        if (scale === 1 && file.size < 600_000) {
          resolve(String(reader.result));
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Upload an admin image and return its hosted URL. The image is downscaled
 * in the browser first, then POSTed to /api/admin/upload, which stores it on
 * Urban Cloud (or the local media store as fallback) and returns a URL to
 * save instead of a bulky data URL. If the request itself fails, the data
 * URL is returned so the upload is never lost (bootstrap rewrites data URLs
 * to /api/media/<hash> at serve time).
 */
export async function uploadImageFile(file: File, maxSide = 1200): Promise<string> {
  const dataUrl = await fileToDataUrl(file, maxSide);
  try {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ dataUrl }),
    });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; url?: string } | null;
    if (res.ok && json?.ok && typeof json.url === 'string' && json.url) return json.url;
  } catch {
    // fall through to data URL
  }
  return dataUrl;
}
