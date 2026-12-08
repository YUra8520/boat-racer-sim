import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: process.env.GITHUB_PAGES ? '/boat-racer-sim/' : '/',
  build: {
    outDir: 'dist'
  }
});
