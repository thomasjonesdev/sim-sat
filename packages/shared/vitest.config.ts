/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        '**/*.d.ts',
        '**/*.config.ts',
        'dist/',
        'build/',
        "src/types.ts",
        // Configuration files
        'vitest.config.ts',
        'tsconfig.json',
        'package.json',
        // Index files that are just re-exports (but we'll test these lightly)
        // 'src/index.ts', - keeping this one since we have tests
        // Data files
        'src/data/satellite-database.json'
      ],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90
      }
    }
  }
}); 