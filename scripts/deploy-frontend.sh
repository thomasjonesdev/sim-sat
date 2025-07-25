#!/bin/bash

# Frontend Deployment Script using Turborepo Prune
set -e

echo "🚀 Starting Frontend Deployment with Turborepo..."

# Clean any previous deployment artifacts
rm -rf deploy-frontend

# Create pruned workspace for frontend
echo "📦 Pruning workspace for frontend..."
npx turbo prune --scope=@sim-sat/frontend --out-dir=deploy-frontend

# Navigate to pruned workspace
cd deploy-frontend

# Install dependencies (only what's needed for frontend)
echo "📥 Installing dependencies..."
pnpm install --frozen-lockfile

# Build the frontend (and its dependencies)
echo "🔨 Building frontend..."
npx turbo build --filter=@sim-sat/frontend

# Optional: Copy additional deployment files
echo "📋 Preparing deployment artifacts..."
cp -r apps/frontend/dist ./frontend-build
cp apps/frontend/package.json ./frontend-build/

echo "✅ Frontend deployment ready in ./frontend-build"
echo "💡 You can now deploy the ./frontend-build directory" 