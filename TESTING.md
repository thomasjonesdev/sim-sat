# Testing Infrastructure

This document describes the comprehensive testing infrastructure for the Sim-Sat satellite simulation project.

## Overview

The project uses **Vitest** as the testing framework with **v8** coverage reporting across all packages in the monorepo. The testing infrastructure includes:

- **Unit Tests**: Individual component and function testing
- **Integration Tests**: Frontend-backend communication testing
- **Coverage Reporting**: Comprehensive v8 coverage with CI/CD artifacts
- **Performance Testing**: Load and stress testing capabilities

## Architecture

```
sim-sat/
├── apps/
│   ├── frontend/
│   │   ├── src/test/
│   │   │   ├── setup.ts                 # Test environment setup
│   │   │   └── integration/             # Integration tests
│   │   │       ├── socket-integration.test.tsx
│   │   │       └── e2e-communication.test.tsx
│   │   ├── src/components/*.test.tsx    # Component tests
│   │   ├── src/lib/*.test.ts           # Utility tests
│   │   └── vitest.config.ts
│   ├── backend/
│   │   ├── src/test/
│   │   │   ├── setup.ts                 # Test environment setup
│   │   │   └── integration/             # Integration tests
│   │   │       └── socket-integration.test.ts
│   │   ├── src/*.test.ts               # Unit tests
│   │   └── vitest.config.ts
│   └── packages/
│       └── shared/
│           ├── src/*.test.ts           # Shared code tests
│           └── vitest.config.ts
├── scripts/
│   └── coverage-report.js              # Coverage aggregation
└── package.json                        # Root test scripts
```

## Test Scripts

### Individual Package Testing

```bash
# Frontend tests
yarn workspace @sim-sat/frontend test
yarn workspace @sim-sat/frontend test:watch
yarn workspace @sim-sat/frontend test:coverage

# Backend tests
yarn workspace @sim-sat/backend test
yarn workspace @sim-sat/backend test:watch
yarn workspace @sim-sat/backend test:coverage

# Shared package tests
yarn workspace @sim-sat/shared test
yarn workspace @sim-sat/shared test:coverage
```

### Monorepo Testing

```bash
# Run all tests
yarn test

# Watch mode for all packages
yarn test:watch

# Generate coverage for all packages
yarn test:coverage

# Run integration tests only
yarn test:integration

# Run everything (unit + integration)
yarn test:all

# CI/CD ready command
yarn test:ci
```

## Coverage Configuration

### v8 Coverage Settings

Each package is configured with v8 coverage provider:

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 80,      // Frontend/Backend
        functions: 80,  // Frontend/Backend
        branches: 80,   // Frontend/Backend
        statements: 80  // Frontend/Backend
      }
    }
  }
});
```

**Shared Package**: Higher threshold (90%) due to simpler, more testable code.

### Coverage Artifacts

After running `yarn test:coverage`, the following artifacts are generated:

```
apps/frontend/coverage/
├── index.html              # Interactive HTML report
├── coverage-final.json     # Raw coverage data
└── coverage-summary.json   # Summary statistics

apps/backend/coverage/
├── index.html              # Interactive HTML report
├── coverage-final.json     # Raw coverage data
└── coverage-summary.json   # Summary statistics

packages/shared/coverage/
├── index.html              # Interactive HTML report
├── coverage-final.json     # Raw coverage data
└── coverage-summary.json   # Summary statistics
```

### Coverage Report

The custom coverage reporter (`scripts/coverage-report.js`) provides:

- **Color-coded console output**
- **Aggregated coverage statistics**
- **Threshold validation**
- **CI/CD ready exit codes**

```bash
yarn test:coverage
# Generates comprehensive coverage report with:
# - Individual package coverage
# - Aggregate coverage across all packages
# - Visual indicators for coverage quality
# - File paths for all coverage artifacts
```

## Test Categories

### Unit Tests

**Frontend Component Tests**:
- `App.test.tsx` - Main application integration
- `SimulatorControls.test.tsx` - Control panel interactions
- `TelemetryPanel.test.tsx` - Telemetry display logic
- `SatelliteList.test.tsx` - Satellite list functionality

**Frontend Utility Tests**:
- `utils.test.ts` - Utility functions and helpers

**Backend Tests**:
- `simulator.test.ts` - SatelliteSimulator class
- `index.test.ts` - Express server and Socket.IO

**Shared Tests**:
- `constants.test.ts` - Shared constants validation

### Integration Tests

**Frontend Integration**:
- `socket-integration.test.tsx` - Socket.IO client integration
- `e2e-communication.test.tsx` - End-to-end communication flow

**Backend Integration**:
- `socket-integration.test.ts` - Socket.IO server integration

### Test Features

#### Comprehensive Mocking

**Frontend Mocks**:
```typescript
// WebGL, Three.js, Socket.IO, Globe.gl
// satellite.js, ResizeObserver, Canvas APIs
```

**Backend Mocks**:
```typescript
// tle.js library, Performance API
// Socket.IO client for integration tests
```

#### Real-time Testing

- **Socket.IO Communication**: Bidirectional event testing
- **Telemetry Data Flow**: Real-time data updates
- **State Synchronization**: Frontend-backend state consistency
- **Failure Injection**: System failure simulation and recovery

#### Performance Testing

- **High-frequency Updates**: Rapid telemetry processing
- **Concurrent Events**: Multiple simultaneous operations
- **State Consistency**: System stability under load
- **Error Recovery**: Graceful handling of edge cases

## CI/CD Integration

### Coverage Thresholds

The system enforces coverage thresholds:

- **Frontend/Backend**: 80% minimum
- **Shared Package**: 90% minimum
- **Aggregate**: 70% warning, <70% failure

### Exit Codes

- `0` - All tests pass, coverage meets standards
- `1` - Tests fail or coverage below minimum threshold

### Artifacts

Coverage reports are generated in standard formats for CI/CD:

- **HTML**: Human-readable reports
- **JSON**: Machine-readable data
- **JSON-Summary**: Aggregated metrics

## Best Practices

### Writing Tests

1. **Arrange-Act-Assert**: Clear test structure
2. **Descriptive Names**: Tests should be self-documenting
3. **Mock External Dependencies**: Isolate units under test
4. **Test Error Conditions**: Cover edge cases and failures
5. **Integration Coverage**: Test component interactions

### Running Tests

1. **Development**: Use watch mode (`yarn test:watch`)
2. **Pre-commit**: Run full test suite (`yarn test`)
3. **Coverage Check**: Regular coverage analysis (`yarn test:coverage`)
4. **Integration**: Test communication flows (`yarn test:integration`)

### Debugging Tests

1. **UI Mode**: Use `yarn test:ui` for interactive debugging
2. **Isolation**: Run specific test files
3. **Verbose Output**: Enable detailed logging
4. **Coverage**: Check uncovered code paths

## Mock Configurations

### Frontend Test Setup

```typescript
// src/test/setup.ts
// Comprehensive mocking for:
// - WebGL context
// - Three.js objects
// - Socket.IO client
// - Globe.gl visualization
// - satellite.js calculations
// - Browser APIs
```

### Backend Test Setup

```typescript
// src/test/setup.ts
// Mocking for:
// - tle.js satellite data
// - Performance timing
// - File system operations
```

## Performance Considerations

### Test Execution

- **Parallel Execution**: Tests run concurrently where possible
- **Timeout Handling**: Reasonable timeouts for async operations
- **Resource Cleanup**: Proper cleanup in test teardown
- **Memory Management**: Efficient mock object handling

### Coverage Generation

- **Incremental Coverage**: Only affected files in watch mode
- **Threshold Validation**: Early exit on coverage failures
- **Report Generation**: Optimized for CI/CD pipeline

## Troubleshooting

### Common Issues

1. **Socket.IO Connection Issues**: Check mock configuration
2. **WebGL Context Errors**: Verify jsdom setup
3. **Timeout Errors**: Increase timeout for async operations
4. **Coverage Gaps**: Review excluded files and patterns

### Debug Commands

```bash
# Run specific test file
yarn test src/components/App.test.tsx

# Run with debug output
yarn test --reporter=verbose

# Run integration tests only
yarn test:integration

# Generate coverage for specific package
yarn workspace @sim-sat/frontend test:coverage
```

## Future Enhancements

- **Visual Regression Testing**: Screenshot comparison
- **Performance Benchmarking**: Automated performance metrics
- **Accessibility Testing**: ARIA and keyboard navigation
- **Cross-browser Testing**: Multiple browser environments
- **E2E Testing**: Full browser automation with Playwright

---

For more information, see the individual `vitest.config.ts` files in each package and the comprehensive test files in the `src/test/` directories. 