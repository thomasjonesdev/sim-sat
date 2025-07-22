# Build stage
FROM node:20-alpine as builder

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/frontend/package.json ./apps/frontend/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/frontend ./apps/frontend
COPY tsconfig.json ./

# Build shared package first
RUN pnpm --filter @sim-sat/shared build

# Build frontend
ARG VITE_BACKEND_URL
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV NODE_ENV=production

RUN pnpm --filter @sim-sat/frontend build

# Production stage
FROM nginx:alpine

# Install gettext for envsubst
RUN apk add --no-cache gettext

# Copy built files
COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html

# Copy nginx configuration template
COPY apps/frontend/nginx.conf /etc/nginx/nginx.conf.template

# Copy and make startup script executable
COPY apps/frontend/start.sh /start.sh
RUN chmod +x /start.sh

# Expose port (will be dynamic in Cloud Run)
EXPOSE 80

# Use startup script
CMD ["/start.sh"] 