import { Router } from 'express';
import { asyncRoute } from '../lib/http-error.js';
import { query } from '../mysql.js';
import { ensureSeed } from '../lib/seed.js';
import { categoryView } from '../lib/serialize.js';
import { loadAccounts } from './accounts.js';

export const bootstrapApi = Router();

/**
 * 启动数据：游客 { user: null }；登录后返回 user + accounts（含实时余额）+ categories
 * 首次调用会幂等写入预设分类与「现金」账户
 */
bootstrapApi.get(
  '/bootstrap',
  asyncRoute(async (req, res) => {
    if (!req.user) {
      res.json({ user: null });
      return;
    }
    const userId = req.user.id;
    await ensureSeed(userId);
    const [accounts, cats] = await Promise.all([
      loadAccounts(userId),
      query('SELECT * FROM bk_categories WHERE user_id = ? ORDER BY kind ASC, archived ASC, sort ASC, id ASC', [userId]),
    ]);
    res.json({ user: req.user, accounts, categories: cats.map(categoryView) });
  }),
);
