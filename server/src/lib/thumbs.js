import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { CONFIG } from '../config.js';

/** 允许的缩略图宽度档位（前端只按这些档位取图，避免任意尺寸打爆 CPU/磁盘） */
export const THUMB_WIDTHS = [160, 320, 640, 960, 1280];

/** 上传文件名白名单：32 位十六进制 + 图片扩展名 */
const UPLOAD_NAME_RE = /^[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/;

/** 解析 ?w= 参数，非法值返回 0（走原图） */
export function parseThumbWidth(raw) {
  const n = Number(raw);
  return THUMB_WIDTHS.includes(n) ? n : 0;
}

export function isUploadName(name) {
  return UPLOAD_NAME_RE.test(name || '');
}

function thumbDir() {
  return path.join(CONFIG.uploads.dir, '.thumbs');
}

function thumbPath(name, width) {
  return path.join(thumbDir(), `${name}@${width}.jpg`);
}

/**
 * 取（或首次生成）某张上传图片的缩略图，返回可读流所在路径；原图不存在返回 null。
 * GIF 保持原图（避免丢失动画），PNG/WebP 统一转成渐进式 JPEG（体积更小、浏览器兼容）。
 */
export async function ensureThumb(name, width) {
  if (!isUploadName(name)) return null;
  if (path.extname(name).toLowerCase() === '.gif') return null;
  const src = path.join(CONFIG.uploads.dir, name);
  try {
    await fsp.access(src);
  } catch {
    return null;
  }
  const dest = thumbPath(name, width);
  try {
    await fsp.access(dest);
    return dest;
  } catch {
    /* 还未生成 */
  }
  await fsp.mkdir(thumbDir(), { recursive: true });
  const tmp = `${dest}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    await sharp(src, { failOn: 'none' })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 78, mozjpeg: true, progressive: true })
      .toFile(tmp);
    await fsp.rename(tmp, dest);
  } catch (err) {
    await fsp.rm(tmp, { force: true }).catch(() => {});
    throw err;
  }
  return dest;
}

/** 需要为历史图片预先补齐的档位（列表小图 160/320、大图预览 640/1280） */
const WARM_WIDTHS = [160, 320, 640, 1280];

/**
 * 启动后台预热：扫描上传目录里已存在的历史图片，逐个补齐缩略图缓存（已存在则跳过）。
 * 串行执行、单个失败不影响其余，避免占用过多 CPU。
 */
export async function warmThumbs() {
  let names;
  try {
    names = await fsp.readdir(CONFIG.uploads.dir);
  } catch {
    return { total: 0, generated: 0 };
  }
  const files = names.filter((n) => isUploadName(n) && path.extname(n).toLowerCase() !== '.gif');
  let generated = 0;
  for (const name of files) {
    for (const w of WARM_WIDTHS) {
      const dest = thumbPath(name, w);
      try {
        await fsp.access(dest);
        continue;
      } catch {
        /* 缺失，下面生成 */
      }
      try {
        if (await ensureThumb(name, w)) generated += 1;
      } catch (err) {
        console.error('[thumb] 预热失败：', name, w, err?.message);
      }
    }
  }
  if (generated) console.log(`[thumb] 历史图片缩略图补齐完成：${generated} 张（共 ${files.length} 张原图）`);
  return { total: files.length, generated };
}

/** 启动时清理过期的缩略图缓存（原图已删或超过 90 天未访问的） */
export async function pruneThumbCache() {
  const dir = thumbDir();
  let names;
  try {
    names = await fsp.readdir(dir);
  } catch {
    return;
  }
  const now = Date.now();
  const maxAge = 90 * 24 * 3600 * 1000;
  await Promise.all(
    names.map(async (f) => {
      const p = path.join(dir, f);
      try {
        const st = await fsp.stat(p);
        if (now - st.mtimeMs > maxAge) await fsp.unlink(p);
      } catch {
        /* ignore */
      }
    }),
  );
}
