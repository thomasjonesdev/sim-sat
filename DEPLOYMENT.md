# Deployment Guide

This guide explains how to deploy the sim-sat application, which consists of a React frontend and a Node.js backend with Socket.IO.

## Architecture Overview

- **Frontend**: React + Vite (deployed to Vercel)
- **Backend**: Node.js + Express + Socket.IO (needs external hosting)
- **Real-time Communication**: Socket.IO WebSockets

## Why Split Deployment?

Vercel's serverless functions don't support persistent WebSocket connections required by Socket.IO. Therefore:
- Frontend → Vercel (static hosting)
- Backend → Railway/Render/Heroku (persistent processes)

## Frontend Deployment (Vercel)

### 1. Connect Repository
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your GitHub repository

### 2. Configure Build Settings
Vercel should auto-detect the `vercel.json` configuration, but verify:
- **Build Command**: `yarn build:shared && yarn build:frontend`
- **Output Directory**: `apps/frontend/dist`
- **Install Command**: `yarn install`

### 3. Environment Variables
Set these in Vercel dashboard:
```
NODE_ENV=production
VITE_BACKEND_URL=https://your-backend-url.com
```

### 4. Deploy
Click "Deploy" - Vercel will build and deploy your frontend.

## Backend Deployment Options

### Option 1: Railway (Recommended)

1. **Install Railway CLI**:
   ```bash
   npm install -g @railway/cli
   ```

2. **Login and Initialize**:
   ```bash
   railway login
   railway init
   ```

3. **Deploy**:
   ```bash
   railway up
   ```

4. **Configure Environment**:
   - Set `NODE_ENV=production`
   - Set `PORT` (Railway provides this automatically)
   - Configure CORS origin to your Vercel frontend URL

### Option 2: Render

1. Go to [Render Dashboard](https://render.com)
2. Create new "Web Service"
3. Connect your repository
4. Configure:
   - **Build Command**: `yarn build:shared && yarn build:backend`
   - **Start Command**: `yarn workspace @sim-sat/backend start`
   - **Environment**: Node.js

### Option 3: Heroku

1. **Install Heroku CLI**
2. **Create app**:
   ```bash
   heroku create your-app-name
   ```
3. **Add buildpack**:
   ```bash
   heroku buildpacks:set heroku/nodejs
   ```
4. **Deploy**:
   ```bash
   git push heroku main
   ```

## Frontend Configuration Update

After deploying your backend, update your frontend to connect to the production backend URL instead of localhost.

### Update Socket.IO Connection
Find your socket connection code and ensure it uses the environment variable:

```typescript
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
const socket = io(BACKEND_URL);
```

## CORS Configuration

Update your backend CORS settings to allow your Vercel frontend:

```typescript
// In apps/backend/src/index.ts
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? 'https://your-vercel-app.vercel.app' 
      : 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://your-vercel-app.vercel.app' 
    : 'http://localhost:3000'
}));
```

## Environment Variables Summary

### Frontend (Vercel)
- `NODE_ENV=production`
- `VITE_BACKEND_URL=https://your-backend-url.com`

### Backend (Railway/Render/Heroku)
- `NODE_ENV=production`
- `PORT=3001` (or auto-assigned)
- Frontend URL for CORS configuration

## Deployment Checklist

- [ ] Backend deployed and running
- [ ] Frontend environment variables configured
- [ ] CORS origins updated
- [ ] Socket.IO connection URL updated
- [ ] Frontend deployed to Vercel
- [ ] Test real-time connection between frontend and backend

## Troubleshooting

### Connection Issues
- Check browser developer tools for WebSocket connection errors
- Verify CORS configuration allows your frontend domain
- Ensure backend health endpoint is accessible

### Build Issues
- Verify all dependencies are in the correct package.json files
- Check that shared package builds successfully first
- Ensure TypeScript compilation succeeds

## Alternative: All-in-One Platform

If you prefer a single platform, consider:
- **Railway**: Can host both frontend and backend
- **Render**: Can host both with separate services
- **DigitalOcean App Platform**: Supports both static sites and services

These platforms can handle the WebSocket requirements of your Socket.IO backend. 