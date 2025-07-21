#!/bin/sh

# Set default port if not provided
export PORT=${PORT:-80}

# Substitute environment variables in nginx config
envsubst '${PORT}' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf

# Start nginx
exec nginx -g 'daemon off;' 