import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
import { criticalCssPlugin } from './scripts/criticalCssPlugin.js';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), criticalCssPlugin(__dirname)],
  define: {
    'process.env': {},
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['react', 'react-dom', 'reselect'],
  },
  server: {
    host: true,
    port: 3000,
    strictPort: true,
    allowedHosts: [
      'zones-continuous-freebsd-gazette.trycloudflare.com',
    ],
    open: false,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        ws: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },




  build: {
    chunkSizeWarningLimit: 1000,
    target: 'esnext',
    cssCodeSplit: true,
    cssMinify: true,
    sourcemap: false,
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react-router-dom',
      'react-redux',
      '@reduxjs/toolkit',
      'axios',
      'clsx',
      'tailwind-merge',
    ],
  }
})
