import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: el build funciona en GitHub Pages sin importar el nombre del repo.
  base: './',
  oxc: {
    jsx: { runtime: 'automatic', importSource: 'preact' },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
