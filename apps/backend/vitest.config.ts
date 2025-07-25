/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/___tests___/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'src/test/',
        'src/___tests___/',
        '**/*.d.ts',
        '**/*.config.ts',
        'dist/',
        'build/',
        // Configuration and setup files
        'eslint.config.js',
        'vitest.config.ts',
        'tsconfig.json',
        'package.json',
        // Index files that are just re-exports
        'src/index.ts',
        'src/simulator/index.ts',
        // Integration test files
        'src/___tests___/**/*',
        // Setup and configuration
        'src/test/**/*'
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80
      }
    }
  },
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
}); 