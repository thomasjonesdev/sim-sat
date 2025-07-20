# Google Cloud Platform Deployment Guide

This guide explains how to deploy your sim-sat application to Google Cloud Platform using GitHub Actions for automated CI/CD.

## Architecture Overview

- **Frontend**: React SPA served by Nginx on Cloud Run
- **Backend**: Node.js + Express + Socket.IO on Cloud Run
- **Deployment**: Automated via GitHub Actions
- **Container Registry**: Google Container Registry (GCR)

## Prerequisites

1. **Google Cloud Platform Account**
2. **GitHub Repository**
3. **GCP Project with billing enabled**

## Setup Instructions

### 1. Enable Required GCP Services

```bash
# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

### 2. Create Service Account

```bash
# Create service account
gcloud iam service-accounts create github-actions \
    --description="Service account for GitHub Actions" \
    --display-name="GitHub Actions"

# Get your project ID
export PROJECT_ID=$(gcloud config get-value project)

# Grant necessary permissions
gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/run.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/storage.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:github-actions@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/iam.serviceAccountUser"

# Create and download service account key
gcloud iam service-accounts keys create key.json \
    --iam-account=github-actions@$PROJECT_ID.iam.gserviceaccount.com
```

### 3. Configure GitHub Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions

Add these secrets:

| Secret Name | Value | Description |
|-------------|-------|-------------|
| `GCP_PROJECT_ID` | Your GCP Project ID | Found in GCP Console |
| `GCP_SA_KEY` | Contents of `key.json` | Service account key (entire JSON) |

### 4. Commit the GitHub Action

The workflow file `.github/workflows/deploy-gcp.yml` will:

1. **Run Tests**: Execute all tests and linting
2. **Deploy Backend**: Build and deploy to Cloud Run
3. **Deploy Frontend**: Build with backend URL and deploy to Cloud Run
4. **Configure CORS**: Update backend with frontend URL

### 5. Deploy

Push to the `main` branch to trigger deployment:

```bash
git add .
git commit -m "Add GCP deployment"
git push origin main
```

## What Gets Deployed

### Backend Service (`sim-sat-backend`)
- **Container**: Node.js application with Socket.IO
- **Port**: 3001
- **Memory**: 1GB
- **CPU**: 1 vCPU
- **Scaling**: 0-10 instances
- **Timeout**: 1 hour (for long WebSocket connections)

### Frontend Service (`sim-sat-frontend`)
- **Container**: Nginx serving React SPA
- **Port**: 80
- **Memory**: 512MB
- **CPU**: 1 vCPU
- **Scaling**: 0-5 instances
- **Timeout**: 5 minutes

## Environment Variables

### Automatic Configuration
The GitHub Action automatically configures:
- `VITE_BACKEND_URL`: Frontend points to backend Cloud Run URL
- `FRONTEND_URL`: Backend CORS allows frontend Cloud Run URL
- `NODE_ENV=production`: Production mode for both services

### Manual Configuration (if needed)
You can set additional environment variables in Cloud Run:

```bash
# Update backend environment variables
gcloud run services update sim-sat-backend \
    --region us-central1 \
    --set-env-vars="CUSTOM_VAR=value"

# Update frontend environment variables
gcloud run services update sim-sat-frontend \
    --region us-central1 \
    --set-env-vars="CUSTOM_VAR=value"
```

## Monitoring and Logs

### View Logs
```bash
# Backend logs
gcloud logs tail "resource.type=cloud_run_revision AND resource.labels.service_name=sim-sat-backend"

# Frontend logs
gcloud logs tail "resource.type=cloud_run_revision AND resource.labels.service_name=sim-sat-frontend"
```

### Access Services
After deployment, your services will be available at:
- **Frontend**: `https://sim-sat-frontend-[hash]-uc.a.run.app`
- **Backend**: `https://sim-sat-backend-[hash]-uc.a.run.app`

You can find exact URLs in the GitHub Actions logs or:

```bash
# Get service URLs
gcloud run services list --platform=managed --region=us-central1
```

## Cost Optimization

### Cloud Run Pricing
- **CPU**: Only charged when handling requests
- **Memory**: Only charged when container is running
- **Requests**: $0.40 per million requests
- **Free Tier**: 2 million requests per month

### Optimization Tips
1. **Min instances**: Set to 0 for cost savings
2. **Memory allocation**: Right-size based on usage
3. **Request timeout**: Keep reasonable for WebSocket connections
4. **Concurrency**: Optimize based on your application needs

## Troubleshooting

### Common Issues

1. **Service Account Permissions**
   ```bash
   # Check permissions
   gcloud projects get-iam-policy $PROJECT_ID \
       --flatten="bindings[].members" \
       --format="table(bindings.role)" \
       --filter="bindings.members:github-actions@$PROJECT_ID.iam.gserviceaccount.com"
   ```

2. **Container Build Failures**
   - Check GitHub Actions logs
   - Verify Dockerfile syntax
   - Ensure all dependencies are in package.json

3. **WebSocket Connection Issues**
   - Check CORS configuration
   - Verify frontend uses correct backend URL
   - Check Cloud Run allows WebSocket upgrades

4. **Build Timeouts**
   - Increase timeout in GitHub Actions
   - Optimize Docker layers
   - Use multi-stage builds

### Health Checks

Both services include health check endpoints:
- **Backend**: `GET /health`
- **Frontend**: `GET /health`

### Manual Deployment

If you need to deploy manually:

```bash
# Build and push images
docker build -f apps/backend/Dockerfile -t gcr.io/$PROJECT_ID/sim-sat-backend .
docker push gcr.io/$PROJECT_ID/sim-sat-backend

docker build -f apps/frontend/Dockerfile -t gcr.io/$PROJECT_ID/sim-sat-frontend .
docker push gcr.io/$PROJECT_ID/sim-sat-frontend

# Deploy services
gcloud run deploy sim-sat-backend \
    --image gcr.io/$PROJECT_ID/sim-sat-backend \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated

gcloud run deploy sim-sat-frontend \
    --image gcr.io/$PROJECT_ID/sim-sat-frontend \
    --platform managed \
    --region us-central1 \
    --allow-unauthenticated
```

## Custom Domain (Optional)

To use a custom domain:

1. **Map domain in Cloud Run**:
   ```bash
   gcloud run domain-mappings create \
       --service sim-sat-frontend \
       --domain your-domain.com \
       --region us-central1
   ```

2. **Update DNS records** as instructed by GCP

3. **Update CORS configuration** to include your custom domain

## Security Best Practices

1. **Service Account**: Minimal required permissions
2. **CORS**: Specific origins, not wildcards
3. **HTTPS**: Enforced by Cloud Run
4. **Container Security**: Regular base image updates
5. **Secrets**: Use Secret Manager for sensitive data

This setup provides a production-ready, scalable deployment of your sim-sat application on Google Cloud Platform! 