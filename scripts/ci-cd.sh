#!/bin/bash

# CI/CD Script with Turborepo
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting CI/CD Pipeline with Turborepo...${NC}"

# Function to print colored output
print_step() {
    echo -e "${BLUE}📋 Step: $1${NC}"
}

print_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Install dependencies
print_step "Installing dependencies"
pnpm install --frozen-lockfile
print_success "Dependencies installed"

# Type checking
print_step "Running type checks"
if npx turbo typecheck; then
    print_success "Type checking passed"
else
    print_error "Type checking failed"
    exit 1
fi

# Linting
print_step "Running linting"
if npx turbo lint; then
    print_success "Linting passed"
else
    print_error "Linting failed"
    exit 1
fi

# Testing
print_step "Running unit tests"
if npx turbo test; then
    print_success "Unit tests passed"
else
    print_error "Unit tests failed"
    exit 1
fi

# Integration tests
print_step "Running integration tests"
if npx turbo test:integration; then
    print_success "Integration tests passed"
else
    print_error "Integration tests failed"
    exit 1
fi

# Coverage report
print_step "Generating coverage report"
if npx turbo test:coverage; then
    print_success "Coverage report generated"
else
    print_warning "Coverage report generation had issues"
fi

# Build all packages
print_step "Building all packages"
if npx turbo build; then
    print_success "Build completed successfully"
else
    print_error "Build failed"
    exit 1
fi

# Optional: Run deployment if this is a production environment
if [[ "$CI_ENVIRONMENT" == "production" ]]; then
    print_step "Running production deployment"
    
    # Build Docker images
    print_step "Building Docker images"
    docker build -f Dockerfile.frontend -t sim-sat-frontend:latest .
    docker build -f Dockerfile.backend -t sim-sat-backend:latest .
    print_success "Docker images built"
    
    # Tag images for registry (if needed)
    if [[ -n "$DOCKER_REGISTRY" ]]; then
        print_step "Tagging images for registry"
        docker tag sim-sat-frontend:latest $DOCKER_REGISTRY/sim-sat-frontend:latest
        docker tag sim-sat-backend:latest $DOCKER_REGISTRY/sim-sat-backend:latest
        print_success "Images tagged for registry"
    fi
fi

print_success "🎉 CI/CD Pipeline completed successfully!"

# Print final summary
echo -e "\n${GREEN}📊 Pipeline Summary:${NC}"
echo -e "✅ Type checking: Passed"
echo -e "✅ Linting: Passed"
echo -e "✅ Unit tests: Passed"
echo -e "✅ Integration tests: Passed"
echo -e "✅ Build: Passed"
if [[ "$CI_ENVIRONMENT" == "production" ]]; then
    echo -e "✅ Docker images: Built"
fi 