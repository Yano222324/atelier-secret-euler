import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Tout est réuni dans un seul fichier HTML, jouable d'un double-clic, sans serveur.
export default defineConfig(({ mode }) => ({
  base: './',
  define: { __PROBE__: JSON.stringify(mode === 'e2e') },
  plugins: [viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000, outDir: mode === 'e2e' ? 'node_modules/.e2e' : 'jeu' },
  test: { include: ['tests/**/*.test.ts'] },
}));
