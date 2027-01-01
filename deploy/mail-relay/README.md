# 📮 终身岛民 · Linux 邮箱中继服务部署模板

本目录提供 Linux 自建邮件中继服务（兼容 **QQ 邮箱 / 163 邮箱 / 阿里个人邮箱 / Gmail**）。

- `GET /api/health`（健康检查）
- `POST /api/mail/send`（SMTP 发信，支持照片/音频/视频附件）
- `GET /api/mail/inbox`（分页收取家长来信和附件目录，保留 163 邮箱 `IMAP ID` 兼容）
- `GET /api/mail/attachment`（获取单份来信原件，支持照片、视频和音频，最多 15 MiB）

---

## 目录文件说明

| 文件 | 用途 |
|---|---|
| `server.mjs` | 中继主程序（Express + Nodemailer + ImapFlow + Mailparser） |
| `inbox.mjs` | 收件箱分页与原件目录 |
| `outbox.mjs` | 按插件的本地邮件 ID 保存 SMTP 回执，重试时复用已保存的回执 |
| `package.json` | 依赖声明（Node.js ≥ 18） |
| `.env.example` | 环境变量模板（内置 QQ / 163 / 阿里邮箱预设） |
| `Dockerfile` & `docker-compose.yml` | Docker 一键容器化部署（含内置健康检查与可选 Caddy HTTPS） |
| `Caddyfile.example` | 自动申请 Let's Encrypt HTTPS 证书的反代配置 |
| `systemd/island-mail-relay.service` | 无 Docker 时的 Linux `systemd` 后台常驻服务模板 |
| `install.sh` | 一键初始化脚本（自动生成高强度随机 `RELAY_TOKEN`） |

---

## 第一步：把本目录上传到 Linux 服务器

将整个 `deploy/mail-relay` 目录复制到你的 Linux 服务器（例如 `/opt/island-mail-relay`）：

```bash
scp -r deploy/mail-relay root@你的服务器IP:/opt/island-mail-relay
ssh root@你的服务器IP
cd /opt/island-mail-relay
chmod +x install.sh
./install.sh
```

编辑生成的 `.env` 文件，填入孩子邮箱与 **16 位邮箱授权码**（不是登录密码！）：

```bash
nano .env
```

必填项示例（QQ 邮箱）：

```env
PORT=8787
RELAY_TOKEN=install.sh已自动生成的随机密钥
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
IMAP_HOST=imap.qq.com
IMAP_PORT=993
IMAP_SECURE=true
MAIL_USER=孩子的QQ邮箱@qq.com
MAIL_PASS=16位邮箱授权码
MAIL_FROM_NAME=小岛民
ALLOWED_PARENT_EMAILS=家长的邮箱@example.com
```

---

## 第二步：启动服务（二选一）

### 方式一：Docker Compose（推荐）

**仅 HTTP 端口（局域网 / IP 访问）：**

```bash
docker compose up -d --build
docker compose logs -f mail-relay
```

**带域名自动 HTTPS（公网推荐，需已把域名解析到服务器 IP）：**

```bash
cp Caddyfile.example Caddyfile
nano Caddyfile   # 把 mail.yourdomain.com 改成你的域名
docker compose --profile https up -d --build
```

> 使用 Caddy HTTPS 时，可把 `docker-compose.yml` 中 `mail-relay` 的端口改为 `"127.0.0.1:8787:8787"`，并仅在防火墙放行 `80` 和 `443`。

---

### 方式二：原生 Node.js + systemd（无需 Docker）

```bash
npm install --omit=dev

sudo cp systemd/island-mail-relay.service /etc/systemd/system/
sudo sed -i "s|/opt/island-mail-relay|$(pwd)|g" /etc/systemd/system/island-mail-relay.service
sudo sed -i "s|/usr/bin/node|$(command -v node)|g" /etc/systemd/system/island-mail-relay.service

sudo systemctl daemon-reload
sudo systemctl enable --now island-mail-relay
sudo systemctl status island-mail-relay
```

查看实时日志：

```bash
sudo journalctl -u island-mail-relay -f
```

---

## 第三步：命令行快速自测

```bash
source .env

# 1. 测试健康检查（应返回 {"ok":true,"serverVersion":"1.3.0",...}）
curl -s -H "Authorization: Bearer ${RELAY_TOKEN}" "http://127.0.0.1:${PORT:-8787}/api/health"

# 2. 测试拉取收件箱（应返回 {"ok":true,"messages":[...]}）
curl -s -H "Authorization: Bearer ${RELAY_TOKEN}" "http://127.0.0.1:${PORT:-8787}/api/mail/inbox"
```

---

## 第四步：在 Obsidian 插件中填入配置

1. 打开插件 → **更多** → **`⚙️ 邮件中继配置`**（或 Obsidian 设置页）。
2. 依次填写：
   - **自建邮件中继服务地址**：`https://mail.yourdomain.com` 或 `http://服务器IP:8787`
   - **中继访问令牌（Bearer Token）**：`.env` 里的 `RELAY_TOKEN`
   - **孩子电子邮箱**：与 `.env` 的 `MAIL_USER` 保持一致
   - **家长电子邮箱**：与 `.env` 的 `ALLOWED_PARENT_EMAILS` 保持一致
3. 点击 **「🔌 保存并测试中继连接」**，提示连接成功即可开始发信、发悬赏和发家风邮件！

---

## 常见排错

- **防火墙未放行端口**：Ubuntu/Debian 执行 `sudo ufw allow 8787/tcp`（若用 Caddy 则放行 `80/tcp` 和 `443/tcp`）；云服务器还需在厂商控制台「安全组」放行对应端口。
- **报 `535 Authentication failed`**：检查 `.env` 中的 `MAIL_PASS` 是否填成了邮箱登录密码，QQ/163 必须填写网页端生成的 **IMAP/SMTP 授权码**。
- **收不到家长发来的家风/悬赏邮件**：检查家长发信地址是否与插件内配置的「家长电子邮箱」及 `.env` 中 `ALLOWED_PARENT_EMAILS` 一致；同时确认主题以 `家风：` / `家庭约定：` / `悬赏：` 开头。
- **上次 SMTP 发信结果未确认**：中继已开始发送，未能确认最终结果。先核对收件箱与中继日志。Docker Compose 的 `mail_outbox` 卷、原生部署的 `.outbox` 目录（或 `RELAY_OUTBOX_DIR`）用于保存历史回执，升级时按原路径保留。插件更新由 BRAT 安装，中继需在服务器上单独更新。
