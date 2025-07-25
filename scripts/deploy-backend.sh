#!/bin/bash

# Backend Deployment Script using Turborepo Prune
set -e

echo "🚀 Starting Backend Deployment with Turborepo..."

# Clean any previous deployment artifacts
rm -rf deploy-backend

# Create pruned workspace for backend
echo "📦 Pruning workspace for backend..."
npx turbo prune --scope=@sim-sat/backend --out-dir=deploy-backend

# Navigate to pruned workspace
cd deploy-backend

# Install dependencies (only what's needed for backend)
echo "📥 Installing dependencies..."
pnpm install --frozen-lockfile

# Build the backend (and its dependencies)
echo "🔨 Building backend..."
npx turbo build --filter=@sim-sat/backend

# Optional: Copy additional deployment files
echo "📋 Preparing deployment artifacts..."
cp -r apps/backend/dist ./backend-build
cp -r apps/backend/public ./backend-build/
cp apps/backend/package.json ./backend-build/

echo "✅ Backend deployment ready in ./backend-build"
echo "💡 You can now deploy the ./backend-build directory" 