/** 上传后图片地址：/jz/uploads/<32位十六进制>.<ext> */
const UPLOAD_URL_RE = /^\/jz\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/i;

/** 与服务端 server/src/lib/thumbs.js 的 THUMB_WIDTHS 保持一致 */
const THUMB_WIDTHS = [160, 320, 640, 960, 1280];

/**
 * 给本服务上传的记录图片换成对应档位的缩略图地址（服务端 ?w= 按需生成并缓存）。
 * 非本服务地址或 GIF 原样返回。
 */
export function thumbUrl(url: string | null | undefined, width: number): string {
  if (!url) return '';
  if (!UPLOAD_URL_RE.test(url)) return url;
  if (/\.gif$/i.test(url)) return url;
  const w = THUMB_WIDTHS.find((x) => x >= width) ?? THUMB_WIDTHS[THUMB_WIDTHS.length - 1];
  return `${url}?w=${w}`;
}

const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.82;
/** 尺寸和体积都已足够小的图片不重新编码 */
const SMALL_BYTES = 500 * 1024;

async function decodeImage(file: File): Promise<ImageBitmap | null> {
  if (typeof createImageBitmap !== 'function') return null;
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    try {
      return await createImageBitmap(file);
    } catch {
      return null;
    }
  }
}

/**
 * 上传前在浏览器端压缩：最长边不超过 1600px、转 JPEG 0.82。
 * 手机原图 5~10MB 通常压到 200~500KB，上传和后续加载都快很多；GIF 保持原样，失败则回退原文件。
 */
export async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;
  const bitmap = await decodeImage(file);
  if (!bitmap) return file;
  try {
    const { width, height } = bitmap;
    const maxEdge = Math.max(width, height);
    const scale = Math.min(1, MAX_EDGE / maxEdge);
    if (scale === 1 && file.size <= SMALL_BYTES) return file;

    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    // 统一铺白底，避免透明 PNG 转 JPEG 后变黑
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob) return file;
    // 压完反而更大（例如原本就是小尺寸高压缩图）就保留原图
    if (blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    return file;
  } finally {
    bitmap.close?.();
  }
}
