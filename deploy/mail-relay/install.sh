#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================="
echo "  终身岛民 · Linux 邮箱中继一键初始化脚本"
echo "=========================================="

if [ ! -f ".env" ]; then
  cp .env.example .env
  if command -v openssl >/dev/null 2>&1; then
    RAND_TOKEN="$(openssl rand -hex 24)"
  else
    RAND_TOKEN="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  fi
  sed -i "s|RELAY_TOKEN=change-me-to-a-strong-random-token|RELAY_TOKEN=${RAND_TOKEN}|" .env
  chmod 600 .env
  echo "[OK] 已生成 .env 并自动创建随机 RELAY_TOKEN（权限已设为 600）"
else
  echo "[INFO] 检测到已有 .env，跳过覆盖"
fi

echo ""
echo "请选择部署方式："
echo "  1) Docker Compose（推荐，环境隔离且支持一键 Caddy HTTPS）"
echo "  2) 原生 Node.js + systemd 后台服务"
read -rp "请输入选项 [1/2，默认 1]: " MODE
MODE="${MODE:-1}"

if [ "$MODE" = "1" ]; then
  if ! command -v docker >/dev/null 2>&1; then
    echo "[ERROR] 未检测到 docker，请先安装 Docker：https://docs.docker.com/engine/install/"
    exit 1
  fi
  echo ""
  echo ">>> 下一步操作："
  echo "1. 编辑配置文件填入孩子邮箱与 16 位授权码："
  echo "     nano ${SCRIPT_DIR}/.env"
  echo "2. 启动服务（HTTP 端口模式）："
  echo "     docker compose up -d --build"
  echo "   （如有域名需自动 HTTPS：cp Caddyfile.example Caddyfile && nano Caddyfile && docker compose --profile https up -d --build）"
  echo "3. 查看运行日志："
  echo "     docker compose logs -f mail-relay"
else
  if ! command -v node >/dev/null 2>&1; then
    echo "[ERROR] 未检测到 Node.js，请先安装 Node.js >= 18"
    exit 1
  fi
  NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
  if [ "$NODE_MAJOR" -lt 18 ]; then
    echo "[ERROR] 当前 Node.js 版本为 $(node -v)，要求 >= 18"
    exit 1
  fi
  echo "[INFO] 正在安装生产依赖..."
  npm install --omit=dev
  echo "[OK] 依赖安装完成"
  echo ""
  echo ">>> 下一步操作："
  echo "1. 编辑配置文件填入孩子邮箱与 16 位授权码："
  echo "     nano ${SCRIPT_DIR}/.env"
  echo "2. 注册并启动 systemd 后台服务："
  echo "     sudo cp ${SCRIPT_DIR}/systemd/island-mail-relay.service /etc/systemd/system/"
  echo "     sudo sed -i 's|/opt/island-mail-relay|${SCRIPT_DIR}|g' /etc/systemd/system/island-mail-relay.service"
  echo "     sudo sed -i 's|/usr/bin/node|'\"\$(command -v node)\"'|g' /etc/systemd/system/island-mail-relay.service"
  echo "     sudo systemctl daemon-reload"
  echo "     sudo systemctl enable --now island-mail-relay"
  echo "3. 查看服务状态与日志："
  echo "     sudo systemctl status island-mail-relay"
  echo "     sudo journalctl -u island-mail-relay -f"
fi

echo ""
echo ">>> 启动后可用以下命令验证健康检查："
echo '  source .env && curl -H "Authorization: Bearer ${RELAY_TOKEN}" "http://127.0.0.1:${PORT:-8787}/api/health"'
