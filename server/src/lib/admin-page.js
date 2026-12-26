/** /jz/admin 举报管理页（独立 HTML，不走 SPA；接口需请求头 x-admin-token） */
export const adminPageHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>小账本 · 举报管理</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif; background: #f4f4f7; color: #1b1b1f; font-size: 14px; line-height: 1.6; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 24px 16px 60px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: #7a7a84; font-size: 12px; margin-bottom: 16px; }
  .card { background: #fff; border: 1px solid #e3e3ea; border-radius: 14px; padding: 14px 16px; margin-bottom: 12px; }
  .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .between { justify-content: space-between; }
  input[type=password], input[type=text] { height: 38px; border: 1px solid #d8d8e0; border-radius: 10px; padding: 0 12px; font-size: 14px; flex: 1; min-width: 180px; }
  button { height: 34px; padding: 0 14px; border-radius: 10px; border: 1px solid #d8d8e0; background: #fff; font-size: 13px; cursor: pointer; font-family: inherit; }
  button.primary { background: #ff2b4e; border-color: #ff2b4e; color: #fff; font-weight: 600; }
  button.danger { border-color: #f0b4b4; color: #c02626; background: #fff6f6; }
  button:disabled { opacity: .5; cursor: default; }
  .tabs { display: flex; gap: 6px; margin: 14px 0; flex-wrap: wrap; }
  .tab { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid #d8d8e0; background: #fff; font-size: 13px; cursor: pointer; }
  .tab.on { background: #1b1b1f; color: #fff; border-color: #1b1b1f; }
  .muted { color: #7a7a84; font-size: 12px; }
  .tag { display: inline-block; padding: 1px 8px; border-radius: 999px; background: #f1f1f5; font-size: 12px; color: #4b4b53; }
  .tag.pending { background: #fff3d6; color: #8a5a00; }
  .tag.hidden { background: #ffe4e8; color: #b3072a; }
  .tag.dismissed { background: #eaf6ef; color: #146c43; }
  .snap { background: #fafafb; border: 1px solid #eeeef2; border-radius: 10px; padding: 10px 12px; margin: 10px 0; }
  .amt { font-weight: 700; font-size: 16px; font-variant-numeric: tabular-nums; }
  .amt.expense { color: #1b1b1f; } .amt.income { color: #0e9f6e; }
  .note { color: #4b4b53; margin-top: 2px; white-space: pre-wrap; word-break: break-word; }
  .actions { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
  .empty { text-align: center; color: #7a7a84; padding: 40px 0; }
  .err { color: #c02626; font-size: 13px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>举报管理</h1>
  <div class="sub">小账本 · /jz/admin · 口令保存在本机浏览器，仅用于本次管理操作</div>

  <div class="card" id="loginCard">
    <div class="row">
      <input type="password" id="token" placeholder="请输入管理口令（JZ_ADMIN_TOKEN）" autocomplete="off" />
      <button class="primary" id="enterBtn">进入</button>
    </div>
    <div class="err" id="loginErr"></div>
  </div>

  <div id="panel" style="display:none">
    <div class="row between">
      <div class="tabs" id="tabs">
        <button class="tab on" data-status="pending">待处理 <span id="cPending"></span></button>
        <button class="tab" data-status="all">全部 <span id="cTotal"></span></button>
        <button class="tab" data-status="hidden">已下架</button>
        <button class="tab" data-status="dismissed">已忽略</button>
      </div>
      <button id="logoutBtn">更换口令</button>
    </div>
    <div id="list"></div>
  </div>
</div>

<script>
(function () {
  var KEY = 'jz_admin_token';
  var tokenInput = document.getElementById('token');
  var loginCard = document.getElementById('loginCard');
  var panel = document.getElementById('panel');
  var listEl = document.getElementById('list');
  var errEl = document.getElementById('loginErr');
  var state = { token: localStorage.getItem(KEY) || '', status: 'pending' };

  var REASON = { spam: '垃圾广告', abuse: '人身攻击', privacy: '泄露隐私', other: '其他' };
  var STATUS = { pending: '待处理', hidden: '已下架', dismissed: '已忽略' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yuan(cents) {
    var n = Number(cents || 0) / 100;
    return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Content-Type': 'application/json', 'x-admin-token': state.token }, opts.headers || {});
    opts.credentials = 'include';
    return fetch('/jz/api' + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || ('请求失败 ' + res.status));
        return data;
      });
    });
  }

  function showLogin(msg) {
    panel.style.display = 'none';
    loginCard.style.display = 'block';
    errEl.textContent = msg || '';
  }
  function showPanel() {
    loginCard.style.display = 'none';
    panel.style.display = 'block';
  }

  function render(data) {
    var c = data.counts || {};
    document.getElementById('cPending').textContent = c.pending != null ? c.pending : '';
    document.getElementById('cTotal').textContent = c.total != null ? c.total : '';
    if (!data.reports.length) {
      listEl.innerHTML = '<div class="empty">这里还没有记录</div>';
      return;
    }
    listEl.innerHTML = data.reports.map(function (r) {
      var tx = r.transaction;
      var snap = '';
      if (!tx) {
        snap = '<div class="snap"><span class="muted">原动态已被用户删除</span></div>';
      } else {
        var amt = tx.hideAmount ? '<span class="tag">金额已隐藏</span>' : '<span class="amt ' + tx.kind + '">' + (tx.kind === 'income' ? '+' : '-') + '¥' + yuan(tx.amountCents) + '</span>';
        snap = '<div class="snap">' +
          '<div class="row between"><strong>' + esc(tx.author) + '</strong><span class="muted">' + esc(tx.occurredOn) + ' 记账 · ' + esc(tx.category.icon + ' ' + tx.category.name) + '</span></div>' +
          '<div style="margin-top:4px">' + amt + (tx.adminHidden ? ' <span class="tag hidden">已下架</span>' : '') + '</div>' +
          (tx.note ? '<div class="note">' + esc(tx.note) + '</div>' : '') +
          '</div>';
      }
      var actions = [];
      if (tx && !tx.adminHidden) actions.push('<button class="danger" data-act="hide" data-id="' + r.id + '">下架动态</button>');
      if (tx && tx.adminHidden) actions.push('<button data-act="restore" data-id="' + r.id + '">恢复显示</button>');
      if (r.status === 'pending') actions.push('<button data-act="dismiss" data-id="' + r.id + '">忽略举报</button>');
      return '<div class="card">' +
        '<div class="row between"><div><span class="tag ' + r.status + '">' + (STATUS[r.status] || r.status) + '</span> ' +
        '<strong>' + esc(REASON[r.reason] || r.reason) + '</strong>' + (r.detail ? '：<span>' + esc(r.detail) + '</span>' : '') + '</div>' +
        '<span class="muted">' + esc(r.createdAt) + '</span></div>' +
        snap +
        '<div class="actions">' + actions.join('') + '</div>' +
        '</div>';
    }).join('');
  }

  function load() {
    api('/admin/reports?status=' + state.status).then(function (data) {
      showPanel();
      render(data);
    }).catch(function (e) {
      if (/口令|未启用/.test(e.message)) showLogin(e.message);
      else listEl.innerHTML = '<div class="empty">' + esc(e.message) + '</div>';
    });
  }

  document.getElementById('enterBtn').onclick = function () {
    state.token = tokenInput.value.trim();
    if (!state.token) { errEl.textContent = '请输入口令'; return; }
    localStorage.setItem(KEY, state.token);
    load();
  };
  tokenInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('enterBtn').click(); });
  document.getElementById('logoutBtn').onclick = function () {
    localStorage.removeItem(KEY);
    state.token = '';
    tokenInput.value = '';
    showLogin('');
  };
  document.getElementById('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('.tab');
    if (!b) return;
    state.status = b.getAttribute('data-status');
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) { t.classList.toggle('on', t === b); });
    load();
  });
  listEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    var tip = act === 'hide' ? '确认下架这条动态？' : act === 'restore' ? '确认恢复显示？' : '确认忽略这条举报？';
    if (!window.confirm(tip)) return;
    b.disabled = true;
    api('/admin/reports/' + b.getAttribute('data-id') + '/action', { method: 'POST', body: JSON.stringify({ action: act }) })
      .then(load)
      .catch(function (err) { alert(err.message); b.disabled = false; });
  });

  if (state.token) { tokenInput.value = state.token; load(); } else { showLogin(''); }
})();
</script>
</body>
</html>`;
