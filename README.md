# Satellite Simulator - Enhanced with Turborepo

A comprehensive satellite simulation and telemetry platform built with modern TypeScript, React, and Node.js, now optimized with Turborepo for superior build performance and deployment efficiency.

## 🚀 New Features (Turborepo Migration)

### Performance Improvements
- **Parallel Execution**: All tasks run in parallel across packages
- **Smart Caching**: Intelligent caching prevents unnecessary rebuilds
- **Incremental Builds**: Only rebuilds what has changed
- **Remote Caching**: Share cache across team members (when configured)

### Enhanced Deployment
- **Workspace Pruning**: Deploy only necessary dependencies
- **Multi-stage Dockerfiles**: Optimized container builds
- **Deployment Scripts**: Automated deployment with `turbo prune`
- **Reduced Bundle Size**: Significantly smaller deployment artifacts

### Developer Experience
- **Unified Commands**: Single commands for complex operations
- **Visual Progress**: Terminal UI for better task visibility
- **Type Safety**: Enhanced TypeScript checking across workspace
- **Hot Reloading**: Improved development server performance

## 📦 Package Structure

```
sim-sat/
├── apps/
│   ├── frontend/          # @sim-sat/frontend - React application
│   └── backend/           # @sim-sat/backend - Express.js API
├── packages/
│   └── shared/            # @sim-sat/shared - Shared types and utilities
├── scripts/
│   ├── deploy-frontend.sh # Frontend deployment script
│   ├── deploy-backend.sh  # Backend deployment script
│   └── ci-cd.sh          # Complete CI/CD pipeline
├── Dockerfile.frontend    # Optimized frontend container
├── Dockerfile.backend     # Optimized backend container
├── docker-compose.yml     # Multi-service setup
└── turbo.json            # Turborepo configuration
```

## 🛠️ Development Commands

### Quick Start
```bash
# Install dependencies
pnpm install

# Start development servers (both frontend and backend)
turbo dev

# Start individual services
turbo dev --filter=@sim-sat/frontend  # Frontend only
turbo dev --filter=@sim-sat/backend   # Backend only
```

### Building
```bash
# Build all packages
turbo build

# Build specific packages
turbo build --filter=@sim-sat/frontend
turbo build --filter=@sim-sat/backend
turbo build --filter=@sim-sat/shared
```

### Testing & Quality Assurance
```bash
# Run all tests
turbo test

# Run tests with coverage
turbo test:coverage

# Run integration tests
turbo test:integration

# Watch mode for development
turbo test:watch

# Lint all packages
turbo lint

# Type checking
turbo typecheck

# Clean all build artifacts
turbo clean
```

## 🚢 Deployment

### Quick Deployment
```bash
# Deploy frontend (creates optimized build)
pnpm deploy:frontend

# Deploy backend
pnpm deploy:backend

# Deploy both
pnpm deploy:build

# Complete CI/CD pipeline
./scripts/ci-cd.sh
```

### Docker Deployment
```bash
# Build optimized containers
docker build -f Dockerfile.frontend -t sim-sat-frontend .
docker build -f Dockerfile.backend -t sim-sat-backend .

# Or use docker-compose
docker-compose up --build
```

### Manual Deployment with Turbo Prune
```bash
# Create pruned workspace for frontend
turbo prune --scope=@sim-sat/frontend --out-dir=deploy-frontend
cd deploy-frontend && pnpm install && turbo build

# Create pruned workspace for backend
turbo prune --scope=@sim-sat/backend --out-dir=deploy-backend
cd deploy-backend && pnpm install && turbo build
```

## 🎯 Key Benefits

### For Developers
- **Faster Builds**: Cache-aware builds skip unnecessary work
- **Better DX**: Parallel execution and visual progress
- **Type Safety**: Comprehensive TypeScript checking
- **Hot Reloading**: Instant feedback during development

### For DevOps
- **Efficient CI/CD**: Only build what changed
- **Smaller Deployments**: Pruned workspaces reduce artifact size
- **Docker Optimization**: Multi-stage builds with workspace pruning
- **Scalable Architecture**: Easy to add new packages and services

### For Teams
- **Remote Caching**: Share build cache across team members
- **Consistent Builds**: Reproducible builds across environments
- **Parallel Testing**: Run tests across packages simultaneously
- **Dependency Management**: Automatic dependency ordering

## 📊 Performance Metrics

With Turborepo, you can expect:
- **50-90%** faster CI/CD pipelines (cache hits)
- **60-80%** smaller deployment artifacts (pruning)
- **2-5x** faster local development builds
- **Parallel execution** across all packages

## 🔧 Configuration

### Environment Variables
```bash
# Development
NODE_ENV=development

# Production Deployment
CI_ENVIRONMENT=production
DOCKER_REGISTRY=your-registry.com

# Remote Caching (optional)
TURBO_TOKEN=your-turbo-token
TURBO_TEAM=your-team-id
```

### Turborepo Features
- **Smart Caching**: Based on content hashing
- **Parallel Execution**: Automatic task parallelization
- **Dependency Ordering**: Intelligent build order
- **Remote Caching**: Team-shared cache (when configured)

## 📚 Migration Guide

For detailed migration information, see [TURBOREPO_MIGRATION.md](./TURBOREPO_MIGRATION.md).

### Legacy Commands (still supported)
```bash
# Old way (still works)
pnpm --filter @sim-sat/frontend dev

# New way (recommended)
turbo dev --filter=@sim-sat/frontend
```

## 🏗️ Architecture

The monorepo follows a clear dependency hierarchy:
```
@sim-sat/frontend  ←--\
                      └── @sim-sat/shared
@sim-sat/backend   ←--/
```

### Package Responsibilities
- **@sim-sat/shared**: Types, constants, utilities
- **@sim-sat/frontend**: React application with 3D visualization
- **@sim-sat/backend**: Express.js API with Socket.IO

## 🤝 Contributing

1. Install dependencies: `pnpm install`
2. Start development: `turbo dev`
3. Make changes and test: `turbo test`
4. Check types and lint: `turbo typecheck && turbo lint`
5. Build to verify: `turbo build`

## 📈 Monitoring

### Cache Performance
```bash
# View cache statistics
turbo build --summarize

# Force rebuild (bypass cache)
turbo build --force

# View what would run
turbo build --dry-run
```

### Build Analysis
- Monitor build times in CI/CD
- Track cache hit rates
- Analyze bundle sizes in deployment artifacts

## 🔗 Links

- **Turborepo Docs**: https://turbo.build/docs
- **pnpm Workspace**: https://pnpm.io/workspaces
- **Docker Multi-stage**: https://docs.docker.com/develop/dev-best-practices/

---

**Built with ❤️ using Turborepo, TypeScript, React, and Node.js**
