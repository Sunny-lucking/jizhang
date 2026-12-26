import { Router } from 'express';
import express from 'express';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { CONFIG } from '../config.js';
import { asyncRoute } from '../lib/http-error.js';
import { requireLogin } from '../lib/auth.js';
import { fail } from '../lib/validate.js';

export const uploadsApi = Router();

// 直接按原始二进制接收图片（比 multipart 更简单），限制 20MB
const rawImage = express.raw({ type: () => true, limit: CONFIG.uploads.maxBytes });

/** 按文件头（魔数）识别图片格式，不信任客户端声明的 Content-Type */
function detectImage(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (buf.length >= 6) {
    const head = buf.subarray(0, 6).toString('ascii');
    if (head === 'GIF87a' || head === 'GIF89a') return { ext: 'gif', mime: 'image/gif' };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

/** POST /jz/api/uploads：请求体为图片二进制，限登录用户，返回 { url } */
uploadsApi.post(
  '/uploads',
  requireLogin,
  rawImage,
  asyncRoute(async (req, res) => {
    const buf = req.body;
    if (!Buffer.isBuffer(buf) || !buf.length) fail(400, '请选择要上传的图片', 'INVALID_IMAGE');
    const info = detectImage(buf);
    if (!info) fail(400, '仅支持 JPG、PNG、WebP、GIF 图片', 'INVALID_IMAGE_TYPE');

    const name = `${crypto.randomUUID().replace(/-/g, '')}.${info.ext}`;
    await fsp.mkdir(CONFIG.uploads.dir, { recursive: true });
    await fsp.writeFile(path.join(CONFIG.uploads.dir, name), buf);
    res.status(201).json({ url: `${CONFIG.uploads.urlPrefix}/${name}` });
  }),
);

/** 删除上传文件（仅处理本方生成的地址，失败忽略） */
async function removeUploadNow(url) {
  if (!url || typeof url !== 'string') return;
  const m = /^\/jz\/uploads\/([a-f0-9]{32}\.(?:jpg|png|webp|gif))$/.exec(url);
  if (!m) return;
  try {
    await fsp.unlink(path.join(CONFIG.uploads.dir, m[1]));
  } catch {
    /* 文件不存在或已删除 */
  }
}

// 延迟清理：删除记录后保留一段时间，客户端「撤销」重新创建记录时可取消清理
const pendingRemovals = new Map();

export function scheduleUploadRemoval(url, delayMs = 15000) {
  if (!url || typeof url !== 'string') return;
  const prev = pendingRemovals.get(url);
  if (prev) clearTimeout(prev);
  const timer = setTimeout(() => {
    pendingRemovals.delete(url);
    void removeUploadNow(url);
  }, delayMs);
  if (typeof timer.unref === 'function') timer.unref();
  pendingRemovals.set(url, timer);
}

export function cancelUploadRemoval(url) {
  if (!url || typeof url !== 'string') return;
  const timer = pendingRemovals.get(url);
  if (timer) {
    clearTimeout(timer);
    pendingRemovals.delete(url);
  }
}
