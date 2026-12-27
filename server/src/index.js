import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, ROOT } from './config.js';
import { ensureSchema, query } from './mysql.js';
import { attachUser } from './lib/auth.js';
import { HttpError } from './lib/http-error.js';
import { adminPageHtml } from './lib/admin-page.js';
import { bootstrapApi } from './routes/bootstrap.js';
import { feedApi } from './routes/feed.js';
import { transactionsApi } from './routes/transactions.js';
import { categoriesApi } from './routes/categories.js';
import { accountsApi } from './routes/accounts.js';
import { budgetsApi } from './routes/budgets.js';
import { statsApi } from './routes/stats.js';
import { adminApi } from './routes/admin.js';
import { uploadsApi } from './routes/uploads.js';
import { ensureThumb, isUploadName, parseThumbWidth, pruneThumbCache, warmThumbs } from './lib/thumbs.js';

void pruneThumbCache().catch(() => {});
// 历史图片也生成缩略图：启动后在后台补齐，首屏/首次查看无需等待生成
void warmThumbs().catch((err) => console.error('[thumb] 预热异常：', err?.message));

// 启动时确保 bk_* 表存在（只建自己的表，不动主站表结构）
await ensureSchema().catch((err) => {
  console.error('[db] 建表失败，请检查 MySQL 配置：', err.message);
  process.exit(1);
});

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// 健康检查（无需登录）
app.get(
  '/jz/api/health',
  async (req, res) => {
    try {
      await query('SELECT 1');
      res.json({
        ok: true,
        time: new Date().toISOString(),
        database: CONFIG.mysql.database,
        authVerifyUrl: CONFIG.auth.verifyUrl,
      });
    } catch (err) {
      res.status(503).json({ ok: false, error: err.message });
    }
  },
);

// 统一登录：解析共享 Cookie p_session 并向主站内网验票；失败按游客处理，不阻断公开接口
app.use('/jz/api', attachUser);

// 业务接口统一前缀 /jz/api
app.use('/jz/api', uploadsApi, bootstrapApi, feedApi, transactionsApi, categoriesApi, accountsApi, budgetsApi, statsApi, adminApi);

// 记账图片缩略图：GET /jz/uploads/<file>?w=320（按需生成并缓存到 .thumbs，原图不变）
app.get('/jz/uploads/:name', async (req, res, next) => {
  const width = parseThumbWidth(req.query.w);
  if (!width) return next();
  if (!isUploadName(req.params.name)) return next();
  try {
    const file = await ensureThumb(req.params.name, width);
    if (!file) return next();
    res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'image/jpeg');
    res.sendFile(file);
  } catch (err) {
    console.error('[thumb] 生成失败，回退原图：', req.params.name, width, err?.message);
    next();
  }
});

// 记账图片：静态托管上传目录（文件名随机、内容不可变；禁止 MIME 嗅探）
app.use(
  CONFIG.uploads.urlPrefix,
  express.static(CONFIG.uploads.dir, {
    index: false,
    maxAge: '30d',
    immutable: true,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }),
);
app.use(CONFIG.uploads.urlPrefix, (_req, res) => res.status(404).json({ error: '图片不存在', code: 'NOT_FOUND' }));

// 举报管理页：/jz/admin（口令页，数据接口需 x-admin-token）
app.get(['/jz/admin', '/jz/admin/'], (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.type('html').send(adminPageHtml);
});

// 同域子路径 /jz/ 托管前端构建产物（线上 VITE_BASE=/jz/ 构建，Nginx 把 /jz/ 整段反代到本服务）
const distDir = path.join(ROOT, 'web', 'dist');
if (fs.existsSync(distDir)) {
  app.use(CONFIG.basePath, express.static(distDir, { index: false, maxAge: '7d' }));
  app.get(/^\/jz(\/.*)?$/, (req, res, next) => {
    if (
      req.path.startsWith('/jz/api') ||
      req.path.startsWith('/jz/uploads') ||
      req.path === '/jz/admin' ||
      req.path.startsWith('/jz/admin/')
    ) {
      return next();
    }
    // 入口 HTML 不缓存：发版后浏览器能立刻拿到新的带 hash 资源
    res.set('Cache-Control', 'no-cache, must-revalidate');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// 直接访问后端根路径时跳到应用入口（本地预览方便）
app.get('/', (_req, res) => res.redirect(`${CONFIG.basePath}/`));

app.use('/jz/api', (_req, res) => res.status(404).json({ error: '接口不存在', code: 'NOT_FOUND' }));

// 统一错误处理
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: '请求内容不是合法的 JSON', code: 'BAD_JSON' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: '图片不能超过 20MB', code: 'IMAGE_TOO_LARGE' });
  }
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: err?.message || '服务器内部错误', code: err?.code });
});

app.listen(CONFIG.port, () => {
  console.log(`小账本 API 已启动: http://localhost:${CONFIG.port}/jz/api`);
  console.log(
    `  MySQL=${CONFIG.mysql.database}  |  验票=${CONFIG.auth.verifyUrl}  |  静态目录=${fs.existsSync(distDir) ? 'web/dist' : '未构建'}  |  管理页=${CONFIG.admin.token ? '/jz/admin 已启用' : '未配置口令'}`,
  );
});
