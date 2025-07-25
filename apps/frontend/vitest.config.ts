/// <reference types="vitest" />
/// <reference types="@testing-library/jest-dom" />
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()] as any,
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.d.ts',
        '**/*.config.ts',
        'dist/',
        'build/',
        'src/output.css',
        // Configuration and setup files
        'eslint.config.js',
        'vitest.config.ts',
        'vite.config.ts',
        'tailwind.config.js',
        'postcss.config.cjs',
        'tsconfig*.json',
        'package.json',
        'nginx.conf',
        'Dockerfile*',
        // Generated and build files
        'src/vite-env.d.ts',
        'src/output.css',
        'coverage/**/*',
        // Static assets and public files
        'public/**/*',
        'src/assets/**/*',
        'src/components/ui/**/*'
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
      '@': resolve(__dirname, './src'),
    },
  },
  define: {
    IS_REACT_ACT_ENVIRONMENT: true,
  },
}) 