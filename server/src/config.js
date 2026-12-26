import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 仓库根目录（server/src/../..） */
export const ROOT = path.resolve(__dirname, '../..');

// 统一读取仓库根目录的 .env / .env.local，前后端共用一份配置
for (const file of ['.env', '.env.local']) {
  dotenv.config({ path: path.join(ROOT, file), override: false, quiet: true });
}

export const CONFIG = {
  port: Number(process.env.PORT || 8793),
  /** 线上同域子路径：https://<主站域名>/jz/ */
  basePath: '/jz',
  apiBase: '/jz/api',
  mysql: {
    host: (process.env.MYSQL_HOST || '127.0.0.1').trim(),
    port: Number(process.env.MYSQL_PORT || 3306),
    user: (process.env.MYSQL_USER || 'root').trim(),
    password: process.env.MYSQL_PASSWORD || '',
    database: (process.env.MYSQL_DATABASE || 'peigexing').trim(),
    connectionLimit: Number(process.env.MYSQL_POOL_LIMIT || 10),
  },
  // 统一登录：主站内网验票
  auth: {
    verifyUrl: (process.env.AUTH_VERIFY_URL || 'http://127.0.0.1:8787/api/auth/verify').trim(),
    internalSecret: (process.env.AUTH_INTERNAL_SECRET || '').trim(),
  },
  // 举报管理页口令（/jz/admin 与 /jz/api/admin/*）：未配置时后台不可用
  admin: {
    token: (process.env.JZ_ADMIN_TOKEN || '').trim(),
  },
  // 记账图片上传：存本机 server/uploads，由本服务在 /jz/uploads 下托管
  uploads: {
    dir: (process.env.JZ_UPLOAD_DIR || path.join(ROOT, 'server', 'uploads')).trim(),
    urlPrefix: '/jz/uploads',
    maxBytes: 20 * 1024 * 1024,
  },
};
