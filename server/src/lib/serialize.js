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

export function txView(r) {
  return {
    id: Number(r.id),
    kind: r.kind,
    amountCents: Number(r.amount_cents),
    categoryId: Number(r.category_id),
    accountId: Number(r.account_id),
    occurredOn: String(r.occurred_on).slice(0, 10),
    note: r.note || '',
    imageUrl: r.image_url || null,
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
