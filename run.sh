#!/usr/bin/env bash
# Triển khai / cập nhật thiệp cưới trên Ubuntu bằng Docker.
#   ./run.sh            -> lấy code mới (git pull), build lại, chạy lại, dọn rác
#   ./run.sh --no-pull  -> build lại từ code hiện có, không git pull
# Dữ liệu trong ./data được giữ nguyên.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

log() { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mLỗi: %s\033[0m\n' "$*" >&2; exit 1; }

# --- docker & compose
command -v docker >/dev/null 2>&1 || die "Chưa cài Docker. Xem: https://docs.docker.com/engine/install/ubuntu/"
SUDO=""
if ! docker info >/dev/null 2>&1; then
  if sudo -n true 2>/dev/null || [ -t 0 ]; then SUDO="sudo"; else die "Không truy cập được Docker daemon (thêm user vào nhóm docker hoặc chạy bằng sudo)."; fi
  $SUDO docker info >/dev/null 2>&1 || die "Docker daemon chưa chạy: sudo systemctl start docker"
fi
if $SUDO docker compose version >/dev/null 2>&1; then
  COMPOSE="$SUDO docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="$SUDO docker-compose"
else
  die "Chưa có Docker Compose: sudo apt-get install -y docker-compose-plugin"
fi

# --- cấu hình
if [ ! -f .env ]; then
  cp .env.example .env
  PW="$(tr -dc 'a-zA-Z0-9' </dev/urandom | head -c 16 || true)"
  sed -i "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=${PW}/" .env
  log "Đã tạo file .env với mật khẩu admin ngẫu nhiên: ${PW}  (sửa trong .env nếu muốn)"
fi
mkdir -p data

# --- lấy code mới
if [ "${1:-}" != "--no-pull" ] && [ -d .git ]; then
  log "Lấy phiên bản mới (git pull)"
  git pull --ff-only || die "git pull thất bại (có thay đổi cục bộ?). Chạy lại với --no-pull để bỏ qua."
fi

# --- build & chạy
log "Build lại image"
$COMPOSE build --pull
log "Khởi động lại container"
$COMPOSE up -d --remove-orphans

# --- chờ healthcheck
log "Kiểm tra trạng thái"
CID="$($COMPOSE ps -q dam-cuoi)"
STATUS="starting"
for _ in $(seq 1 30); do
  STATUS="$($SUDO docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$CID" 2>/dev/null || echo unknown)"
  [ "$STATUS" = "healthy" ] && break
  [ "$STATUS" = "unhealthy" ] && break
  sleep 2
done
if [ "$STATUS" != "healthy" ]; then
  $COMPOSE logs --tail=50 dam-cuoi || true
  die "Container chưa sẵn sàng (trạng thái: $STATUS)"
fi

# --- dọn rác (chỉ xoá image không còn dùng & build cache cũ; KHÔNG đụng tới volume/dữ liệu)
log "Dọn dẹp image cũ và build cache"
$SUDO docker image prune -f >/dev/null
$SUDO docker builder prune -f --filter "until=24h" >/dev/null

PORT="$(grep -E '^PORT=' .env | cut -d= -f2 || true)"
log "Xong! Thiệp cưới đang chạy tại http://$(hostname -I 2>/dev/null | awk '{print $1}'):${PORT:-3000}  (admin: /admin)"
