import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-oxc'
import * as path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()] as any,
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@sim-sat/shared': path.resolve(__dirname, '../../packages/shared/src'),
    },
  },
})
