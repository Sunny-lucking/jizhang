#!/usr/bin/env python3
"""小账本（记账应用）华为云部署脚本 · 123.249.108.2

线上约定：
  - 主站 peigexing 占用 8787（/）、本项目占用 8793（/jz/），共用 MySQL peigexing 库与 /opt/shared-auth
  - 代码目录 /opt/jz，systemd 服务 jz.service，Nginx 在现有 443 server 块插入 /jz/ 反代
  - 主站「任意门」入口写在 lvyouxianmu/web/src/config/channels.ts，更新主站前端即生效

用法（密码只走环境变量，不落盘）：
  SSH_PASSWORD=xxx python scripts/deploy.py              # 全量：小账本 + Nginx + 主站任意门
  SSH_PASSWORD=xxx python scripts/deploy.py jz           # 只部署小账本（后端+前端+systemd+Nginx）
  SSH_PASSWORD=xxx python scripts/deploy.py main         # 只更新主站前端（任意门入口）
  SSH_PASSWORD=xxx python scripts/deploy.py nginx        # 只配置并重载 Nginx
  SSH_PASSWORD=xxx python scripts/deploy.py inspect      # 只查看远端现状
"""
import glob
import os
import re
import sys
import tarfile
import time

import paramiko

HOST = "123.249.108.2"
PORT = 22
USER = "root"
APP_PORT = 8793
APP = "/opt/jz"
STAMP = time.strftime("%Y%m%d-%H%M%S")
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REMOTE_TAR = f"/tmp/jz-upload-{STAMP}.tar.gz"
MAIN_ROOT = os.path.abspath(os.path.join(ROOT, "..", "lvyouxianmu"))

NGINX_BLOCK = """
    # ===== 小账本 /jz/（前端静态 + /jz/api + /jz/admin 全部由 :8793 托管）=====
    location = /jz {
        return 301 /jz/;
    }
    location ^~ /jz/ {
        client_max_body_size 20m;
        proxy_pass http://127.0.0.1:8793;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
    # ===== /jz/ end =====
"""


def connect():
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    key_path = os.environ.get("SSH_KEY", "").strip()
    kwargs = dict(
        hostname=HOST,
        port=PORT,
        username=USER,
        timeout=25,
        banner_timeout=25,
        auth_timeout=25,
        allow_agent=False,
        look_for_keys=False,
    )
    if key_path:
        kwargs["key_filename"] = key_path
    else:
        pw = os.environ.get("SSH_PASSWORD", "")
        if not pw:
            print("ERROR: 请设置环境变量 SSH_PASSWORD（或 SSH_KEY）", file=sys.stderr)
            sys.exit(2)
        kwargs["password"] = pw
    client.connect(**kwargs)
    return client


def run(client, cmd, timeout=240, check=True):
    _, out, err = client.exec_command(cmd, timeout=timeout)
    o = out.read().decode("utf-8", "replace")
    e = err.read().decode("utf-8", "replace")
    code = out.channel.recv_exit_status()
    if o.strip():
        print(o.rstrip())
    if e.strip():
        print("ERR:", e.rstrip(), file=sys.stderr)
    if check and code != 0:
        raise RuntimeError(f"remote command failed ({code}): {cmd[:100]}")
    return code


def build_jz_tar():
    dist = os.path.join(ROOT, "web", "dist", "index.html")
    if not os.path.isfile(dist):
        raise SystemExit("缺少 web/dist，请先执行 MSYS_NO_PATHCONV=1 VITE_BASE=/jz/ npm run build")
    html = open(dist, encoding="utf-8").read()
    if "/jz/assets/" not in html:
        raise SystemExit("web/dist 不是按 /jz/ 子路径构建的（index.html 未见 /jz/assets/），请用 VITE_BASE=/jz/ 重新构建")
    tmp = os.path.join(os.environ.get("TEMP", "/tmp"), f"jz-upload-{STAMP}.tar.gz")
    with tarfile.open(tmp, "w:gz") as tar:
        for rel in ["package.json", "package-lock.json", "server/package.json", "server/src", "web/package.json", "web/dist"]:
            p = os.path.join(ROOT, rel)
            if not os.path.exists(p):
                raise SystemExit(f"缺少打包文件: {rel}")
            tar.add(p, arcname=rel)
    print(f"打包完成 {tmp} ({os.path.getsize(tmp) // 1024} KB)")
    return tmp


def inspect(client):
    run(client, "hostname; node -v; systemctl is-active peigexing nginx jz 2>&1; ls -d /opt/peigexing /opt/shared-auth /opt/jz 2>&1", check=False)
    run(client, "ss -lntp | grep -E ':87[0-9][0-9] ' || true", check=False)
    run(
        client,
        "grep -n 'listen 443\\|location = /jz\\|location \\^~ /jz\\|location /jz\\|location /fit' /etc/nginx/sites-enabled/peigexing /etc/nginx/conf.d/*.conf 2>/dev/null | head -30 || true",
        check=False,
    )
    run(client, "ls -la /opt/peigexing/web/dist/index.html /opt/jz/web/dist/index.html 2>&1; ls /opt/peigexing/web/dist/assets 2>/dev/null | grep -E '^index-.*\\.js$' | head -3", check=False)


def deploy_jz(client):
    tmp = build_jz_tar()
    sftp = client.open_sftp()
    sftp.put(tmp, REMOTE_TAR)
    sftp.close()
    os.remove(tmp)
    print("上传完成", REMOTE_TAR)

    script = f"""
set -e
APP={APP}
BK=/tmp/jz-backup-{STAMP}
mkdir -p "$BK"
if [ -f "$APP/.env" ]; then cp -a "$APP/.env" "$BK/env" || true; fi
mkdir -p "$APP"
tar xzf {REMOTE_TAR} -C "$APP"

# .env：复用主站 MySQL 与内网验票密钥，保留已有管理口令或自动生成
python3 - <<'PY'
import os, re, secrets
keys = ["MYSQL_HOST", "MYSQL_PORT", "MYSQL_USER", "MYSQL_PASSWORD", "MYSQL_DATABASE", "MYSQL_POOL_LIMIT", "AUTH_INTERNAL_SECRET"]
vals = {{}}
for line in open("/opt/peigexing/.env", encoding="utf-8"):
    m = re.match(r"^([A-Z0-9_]+)=(.*)$", line.strip())
    if m and m.group(1) in keys:
        vals[m.group(1)] = line.strip()
out = [
    "# 由 记账app/scripts/deploy.py 自动生成：与主站共用 MySQL peigexing 库与 /opt/shared-auth",
    "PORT={APP_PORT}",
    "AUTH_VERIFY_URL=http://127.0.0.1:8787/api/auth/verify",
]
if "MYSQL_DATABASE" not in vals:
    vals["MYSQL_DATABASE"] = "MYSQL_DATABASE=peigexing"
for k in keys:
    if k in vals:
        out.append(vals[k])
token = ""
try:
    for line in open("/opt/jz/.env", encoding="utf-8"):
        if line.strip().startswith("JZ_ADMIN_TOKEN="):
            v = line.strip().split("=", 1)[1]
            if v:
                token = v
except FileNotFoundError:
    pass
if not token:
    token = secrets.token_hex(16)
out.append("JZ_ADMIN_TOKEN=" + token)
open("/opt/jz/.env", "w", encoding="utf-8").write("\\n".join(out) + "\\n")
os.chmod("/opt/jz/.env", 0o600)
print("env keys:", [x.split("=")[0] for x in out if "=" in x and not x.startswith("#")])
print("JZ_ADMIN_TOKEN length:", len(token))
PY

cd "$APP"
npm install --omit=dev --no-audit --no-fund
echo "auth-kit -> $(readlink -f node_modules/@peigexing/auth-kit || echo missing)"

NODE_BIN=$(command -v node)
cat > /etc/systemd/system/jz.service <<UNIT
[Unit]
Description=Xiaozhangben (jizhang) API service /jz/
After=network.target mysql.service

[Service]
Type=simple
WorkingDirectory={APP}/server
Environment=NODE_ENV=production
ExecStart=$NODE_BIN src/index.js
Restart=always
RestartSec=3
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable jz >/dev/null 2>&1 || true
systemctl restart jz
sleep 3
echo "jz.service: $(systemctl is-active jz)"
if ! systemctl is-active --quiet jz; then journalctl -u jz -n 30 --no-pager; exit 1; fi
curl -s -m 8 http://127.0.0.1:{APP_PORT}/jz/api/health || true
echo
echo "backup=$BK"
"""
    run(client, "bash -s <<'EOS'\n" + script + "\nEOS", timeout=480)
    config_nginx(client)
    verify(client)


def config_nginx(client):
    """在 443 server 块的 location / 之前插入 ^~ /jz/ 反代（幂等、自动备份、校验失败回滚）"""
    py = r'''
import glob, os, re, shutil, sys
block = __BLOCK__
stamp = "__STAMP__"
targets = []
for p in ["/etc/nginx/sites-enabled/peigexing"] + glob.glob("/etc/nginx/conf.d/*.conf"):
    if os.path.isfile(p):
        real = os.path.realpath(p)
        txt = open(real, encoding="utf-8", errors="ignore").read()
        if "listen 443" in txt and real not in targets:
            targets.append(real)
if not targets:
    print("no nginx 443 conf found")
    sys.exit(1)
for real in targets:
    txt = open(real, encoding="utf-8").read()
    if "location ^~ /jz/" in txt or "location /jz/" in txt:
        # 老配置补丁：确保 /jz/ 反代块允许 20MB 图片上传
        m = re.search(r"location\s+\^~\s+/jz/\s*\{", txt)
        if not m:
            print("already configured:", real)
            continue
        end = txt.find("}", m.end())
        blk = txt[m.start(): end if end != -1 else len(txt)]
        if "client_max_body_size" in blk:
            print("already configured:", real)
            continue
        bak = "/tmp/jz-nginx-backup-" + stamp + "-" + os.path.basename(real)
        shutil.copy2(real, bak)
        new = txt[:m.end()] + "\n        client_max_body_size 20m;" + txt[m.end():]
        open(real, "w", encoding="utf-8").write(new)
        if os.system("nginx -t >/dev/null 2>&1") != 0:
            shutil.copy2(bak, real)
            print("nginx -t failed, restored backup:", bak)
            sys.exit(1)
        print("patched client_max_body_size into existing /jz/ block:", real, "backup:", bak)
        continue
    i443 = txt.find("listen 443")
    m = re.search(r"location\s+/\s*\{", txt[i443:])
    if not m:
        print("cannot locate 'location / {' after listen 443 in", real)
        sys.exit(1)
    pos = i443 + m.start()
    bak = "/tmp/jz-nginx-backup-" + stamp + "-" + os.path.basename(real)
    shutil.copy2(real, bak)
    new = txt[:pos] + block.strip("\n") + "\n\n" + txt[pos:]
    open(real, "w", encoding="utf-8").write(new)
    if os.system("nginx -t >/dev/null 2>&1") != 0:
        shutil.copy2(bak, real)
        print("nginx -t failed, restored backup:", bak)
        sys.exit(1)
    print("inserted /jz/ block into", real, "backup:", bak)
'''
    py = py.replace("__BLOCK__", repr(NGINX_BLOCK)).replace("__STAMP__", STAMP)
    run(client, "python3 - <<'PYEOF'\n" + py + "\nPYEOF")
    code = run(client, "nginx -t", check=False)
    if code != 0:
        raise SystemExit("nginx -t 失败，请检查上面的错误")
    run(client, "systemctl reload nginx && echo 'nginx reloaded'")


def verify(client):
    run(
        client,
        "curl -s -o /dev/null -w 'local 8793 health -> %{http_code}\\n' http://127.0.0.1:8793/jz/api/health; "
        "curl -s -o /dev/null -w 'https /jz/ -> %{http_code}\\n' -k https://127.0.0.1/jz/; "
        "curl -s -o /dev/null -w 'https /jz -> %{http_code}\\n' -k https://127.0.0.1/jz; "
        "curl -s -o /dev/null -w 'https /jz/ledger -> %{http_code}\\n' -k https://127.0.0.1/jz/ledger; "
        "curl -s -o /dev/null -w 'https /jz/api/feed -> %{http_code}\\n' -k 'https://127.0.0.1/jz/api/feed?limit=1'; "
        "curl -s -o /dev/null -w 'https /jz/admin -> %{http_code}\\n' -k https://127.0.0.1/jz/admin; "
        "curl -s -o /dev/null -w 'https main / -> %{http_code}\\n' -k https://127.0.0.1/; "
        "curl -s -o /dev/null -w 'https /api/auth/me -> %{http_code}\\n' -k https://127.0.0.1/api/auth/me",
        check=False,
    )


def deploy_main(client):
    """只更新主站 /opt/peigexing/web/dist（任意门新增入口），不动主站后端与数据"""
    dist = os.path.join(MAIN_ROOT, "web", "dist", "index.html")
    if not os.path.isfile(dist):
        raise SystemExit("缺少 lvyouxianmu/web/dist，请先在 lvyouxianmu 执行 HTTPS=0 npm run build")
    html = open(os.path.join(MAIN_ROOT, "web", "dist", "index.html"), encoding="utf-8").read()
    m = re.search(r"assets/(index-[^\"']+\.js)", html)
    if not m:
        raise SystemExit("主站 index.html 中找不到主 bundle")
    bundle = os.path.join(MAIN_ROOT, "web", "dist", "assets", m.group(1))
    if "小账本" not in open(bundle, encoding="utf-8", errors="ignore").read():
        raise SystemExit("主站新 bundle 未包含「小账本」，请先在 lvyouxianmu 重新构建")

    tmp = os.path.join(os.environ.get("TEMP", "/tmp"), f"lvx-dist-{STAMP}.tar.gz")
    with tarfile.open(tmp, "w:gz") as tar:
        tar.add(os.path.join(MAIN_ROOT, "web", "dist"), arcname="dist")
    remote_tar = f"/tmp/lvx-dist-{STAMP}.tar.gz"
    sftp = client.open_sftp()
    sftp.put(tmp, remote_tar)
    sftp.close()
    os.remove(tmp)
    print(f"主站前端 {m.group(1)} 已上传 ({remote_tar})")

    script = f"""
set -e
BK=/tmp/lvx-dist-backup-{STAMP}.tar.gz
tar czf "$BK" -C /opt/peigexing web/dist
rm -rf /opt/peigexing/web/dist
mkdir -p /opt/peigexing/web
tar xzf {remote_tar} -C /opt/peigexing/web
systemctl restart peigexing
sleep 2
echo "peigexing.service: $(systemctl is-active peigexing)"
ls /opt/peigexing/web/dist/assets | grep -E '^index-.*\\.js$' | head -3
curl -s -m 8 -o /dev/null -w 'local 8787 / -> %{{http_code}}\\n' http://127.0.0.1:8787/
curl -s -m 8 -o /dev/null -w 'https / -> %{{http_code}}\\n' -k https://127.0.0.1/
echo "main dist backup=$BK"
"""
    run(client, "bash -s <<'EOS'\n" + script + "\nEOS", timeout=180)


def main():
    action = sys.argv[1] if len(sys.argv) > 1 else "all"
    client = connect()
    try:
        if action == "inspect":
            inspect(client)
        elif action == "nginx":
            config_nginx(client)
            verify(client)
        elif action == "jz":
            inspect(client)
            deploy_jz(client)
        elif action == "main":
            deploy_main(client)
        elif action == "all":
            inspect(client)
            deploy_jz(client)
            deploy_main(client)
            verify(client)
        else:
            raise SystemExit(f"未知操作: {action}（可选 all/jz/main/nginx/inspect）")
    finally:
        client.close()


if __name__ == "__main__":
    main()
