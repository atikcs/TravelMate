#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${1:-}"
APP_DIR="/opt/travelmate"
ARCHIVE="/root/travelmate.tar.gz"

if [[ $EUID -ne 0 ]]; then
  echo "Please run as root (e.g. sudo bash $0 $DOMAIN)"
  exit 1
fi

echo "==> 1. Ensuring 2 GB swap exists..."
if ! swapon --show | grep -q '/swapfile' && [[ ! -f /swapfile ]]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> 2. Installing system dependencies (Nginx, Certbot, UFW)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y nginx certbot python3-certbot-nginx ufw openssl curl

echo "==> 3. Ensuring Docker & Docker Compose are installed..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
docker --version
docker compose version

echo "==> 4. Configuring firewall..."
ufw allow OpenSSH >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

echo "==> 5. Extracting application files..."
mkdir -p "$APP_DIR"
if [[ -f "$ARCHIVE" ]]; then
  tar -xzf "$ARCHIVE" -C "$APP_DIR"
fi
cd "$APP_DIR"

VPS_IP="$(curl -fsS -4 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"

if [[ ! -f "$APP_DIR/.env" ]]; then
  echo "==> 6. Generating .env with random SQL Server & JWT secrets..."
  SA_PASS="Tm$(openssl rand -hex 8)!9"
  JWT_SECRET="$(openssl rand -hex 32)"
  CORS_LIST="http://${VPS_IP}"
  if [[ -n "$DOMAIN" ]]; then
    CORS_LIST="${CORS_LIST},https://${DOMAIN},https://www.${DOMAIN}"
  fi

  cat > "$APP_DIR/.env" <<EOF
SA_PASSWORD=${SA_PASS}
JWT_KEY=${JWT_SECRET}
SEED_SAMPLE_DATA=true
NEXT_PUBLIC_API_URL=
CORS_ALLOWED_ORIGINS=${CORS_LIST}
EOF
  chmod 600 "$APP_DIR/.env"
  echo "Created $APP_DIR/.env (keep these generated credentials private)."
else
  echo "==> 6. Keeping existing $APP_DIR/.env"
fi

echo "==> 7. Building and starting Docker containers..."
docker compose up -d --build

echo "==> 8. Configuring Nginx reverse proxy..."
if [[ -n "$DOMAIN" ]]; then
  SERVER_NAME="${DOMAIN} www.${DOMAIN}"
else
  SERVER_NAME="_"
fi

cat > /etc/nginx/sites-available/travelmate <<EOF
server {
    listen 80;
    server_name ${SERVER_NAME};

    location /api/ {
        proxy_pass http://127.0.0.1:5080;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/travelmate /etc/nginx/sites-enabled/travelmate
nginx -t
systemctl reload nginx

echo ""
echo "=========================================="
echo "TravelMate deployment is up!"
if [[ -n "$DOMAIN" ]]; then
  echo "HTTP URL : http://${DOMAIN}"
  echo "Enable free HTTPS once DNS points to ${VPS_IP}:"
  echo "  certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
else
  echo "URL      : http://${VPS_IP}"
fi
echo "Check logs: cd ${APP_DIR} && docker compose logs -f api"
echo "=========================================="
