import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'node:fs';
import {defineConfig} from 'vite';
import { bundleBudget } from './scripts/bundle-budget';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), bundleBudget(), {
      name: 'hub-opening',
      transformIndexHtml(html) {
        // Inline only in the Hub entry, ahead of the React bundle.
        return html.replace('<script src="/symples-motion.js?v=kinetic"></script>', () =>
          '<script>' + readFileSync(path.resolve(__dirname, 'public/symples-motion.js'), 'utf8') + '</script>',
        );
      },
    }],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@crm': path.resolve(__dirname, './src/domains/crm'),
        '@chat': path.resolve(__dirname, './src/domains/chat'),
        '@nexus': path.resolve(__dirname, './src/domains/nexus'),
        '@wiki': path.resolve(__dirname, './src/domains/wiki'),
        '@finance': path.resolve(__dirname, './src/domains/finance'),
        '@shared': path.resolve(__dirname, './src/shared'),
        '@core': path.resolve(__dirname, './src/core'),
        '@auth': path.resolve(__dirname, './src/core/auth'),
        '@admin': path.resolve(__dirname, './src/core/admin'),
        '@support': path.resolve(__dirname, './src/domains/support'),
        '@store': path.resolve(__dirname, './src/store'),
        '@domains': path.resolve(__dirname, './src/domains'),
        '@commercial': path.resolve(__dirname, './src/domains/commercial'),
      },
    },
    build: {
      rollupOptions: {
        input: { index: path.resolve(__dirname, 'index.html'), world: path.resolve(__dirname, 'world/index.html') },
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/phaser/')) return 'office-phaser-engine';
            if (id.includes('/node_modules/@tldraw/')) return 'canvas-engine';
            if (id.includes('/node_modules/@tiptap/') || /\/node_modules\/prosemirror-[^/]+\//.test(id)) {
              return 'canvas-rich-text';
            }
            if (/\/node_modules\/(react|react-dom|react-router|react-router-dom)\//.test(id)) return 'vendor';
            if (/\/node_modules\/(@firebase|firebase)\/(firestore|storage)(-|\/)/.test(id)) return 'firebase-data';
            if (/\/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
            if (/\/node_modules\/(sonner)\//.test(id)) return 'ui';
            if (id.includes('/node_modules/recharts/')) return 'charts';
          },
        },
      },
      chunkSizeWarningLimit: 800,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/api': {
          target: 'https://hub-central-crm.vercel.app',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
