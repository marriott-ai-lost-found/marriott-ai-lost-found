/**
 * Kompresi gambar di browser sebelum upload.
 *
 * Vercel Functions membatasi body request 4,5 MB, sedangkan validasi aplikasi
 * mengizinkan foto sampai 5 MB. Untuk foto besar (> 3,6 MB) gambar diperkecil
 * dan diubah ke JPEG agar unggahan tetap berhasil di hosting serverless maupun lokal.
 * Foto kecil dikembalikan apa adanya (tidak mengubah kualitas).
 */
const MAX_BYTES = Math.round(3.6 * 1024 * 1024);
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

function renameToJpg(name: string): string {
  const base = name.replace(/\.[^.]+$/, '') || 'photo';
  return `${base}.jpg`;
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca gambar'));
    };
    img.src = url;
  });
}

function renderJpeg(source: ImageBitmap | HTMLImageElement, maxDim: number, quality: number): Promise<Blob> {
  const srcW = 'width' in source ? source.width : 0;
  const srcH = 'height' in source ? source.height : 0;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas tidak tersedia'));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Gagal mengompres gambar'))),
      'image/jpeg',
      quality,
    );
  });
}

export async function compressImageForUpload(file: File, maxBytes = MAX_BYTES): Promise<File> {
  if (file.size <= maxBytes) return file;
  if (!ALLOWED.includes(file.type)) return file;
  let bitmap: ImageBitmap | HTMLImageElement | null = null;
  try {
    bitmap = await loadBitmap(file);
    let maxDim = 2400;
    let quality = 0.9;
    let blob = await renderJpeg(bitmap, maxDim, quality);
    for (let attempt = 0; blob.size > maxBytes && attempt < 4; attempt += 1) {
      maxDim = Math.round(maxDim * 0.8);
      quality = Math.max(0.6, quality - 0.08);
      blob = await renderJpeg(bitmap, maxDim, quality);
    }
    if (blob.size < file.size) {
      return new File([blob], renameToJpg(file.name), { type: 'image/jpeg', lastModified: Date.now() });
    }
    return file;
  } catch {
    return file;
  } finally {
    if (bitmap && 'close' in bitmap && typeof bitmap.close === 'function') bitmap.close();
  }
}
