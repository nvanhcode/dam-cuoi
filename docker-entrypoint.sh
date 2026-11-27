#!/bin/sh
# Đảm bảo thư mục dữ liệu (volume) ghi được, rồi chạy app bằng user "node" (không chạy bằng root)
set -e
mkdir -p "$DATA_DIR/uploads"
if [ "$(id -u)" = "0" ]; then
  chown -R node:node "$DATA_DIR"
  exec su-exec node "$@"
fi
exec "$@"
