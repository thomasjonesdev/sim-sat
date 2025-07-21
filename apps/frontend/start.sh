#!/bin/sh

# Set default port if not provided (Cloud Run will override this)
export PORT=${PORT:-80}

# Substitute environment variables in nginx config
envsubst '${PORT}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf

# Debug: show the final config
echo "=== Final nginx config ==="
cat /etc/nginx/nginx.conf | grep -A 5 -B 5 "listen"
echo "=========================="

# Start nginx
exec nginx -g 'daemon off;' 