/** 数据库行 → 前端 JSON 形状（统一数字 / 布尔口径） */

export function accountView(r) {
  return {
    id: Number(r.id),
    name: r.name,
    type: r.type,
    initialBalanceCents: Number(r.initial_balance_cents),
    balanceCents: r.balance_cents != null ? Number(r.balance_cents) : Number(r.initial_balance_cents),
    sort: Number(r.sort),
    archived: Boolean(Number(r.archived)),
  };
}

export function categoryView(r) {
  return {
    id: Number(r.id),
    kind: r.kind,
    name: r.name,
    icon: r.icon || '',
    sort: Number(r.sort),
    archived: Boolean(Number(r.archived)),
  };
}

/** 解析一条记录的图片列表：优先 image_urls（JSON 数组），旧数据回退到单个 image_url */
export function parseTxImages(row) {
  let list = [];
  if (row.image_urls) {
    try {
      const parsed = typeof row.image_urls === 'string' ? JSON.parse(row.image_urls) : row.image_urls;
      if (Array.isArray(parsed)) list = parsed.filter((u) => typeof u === 'string' && u);
    } catch {
      /* 损坏的 JSON 当作没有，回退旧字段 */
    }
  }
  if (!list.length && row.image_url) list = [row.image_url];
  return list.slice(0, 9);
}

export function txView(r) {
  const images = parseTxImages(r);
  return {
    id: Number(r.id),
    kind: r.kind,
    amountCents: Number(r.amount_cents),
    categoryId: Number(r.category_id),
    accountId: Number(r.account_id),
    occurredOn: String(r.occurred_on).slice(0, 10),
    note: r.note || '',
    imageUrl: images[0] || null,
    images,
    isPublic: Boolean(Number(r.is_public)),
    hideAmount: Boolean(Number(r.hide_amount)),
    adminHidden: Boolean(Number(r.admin_hidden)),
    publicAt: r.public_at || null,
    createdAt: r.created_at || null,
    updatedAt: r.updated_at || null,
    category: {
      id: Number(r.category_id),
      name: r.category_name || '',
      icon: r.category_icon || '',
    },
    account: {
      id: Number(r.account_id),
      name: r.account_name || '',
      type: r.account_type || 'cash',
    },
  };
}

export function authorView(r) {
  return {
    id: r.user_id,
    name: r.author_name || '记账用户',
    avatar: r.author_avatar || null,
    avatarColor: r.author_avatar_color || '#4d9de0',
  };
}
