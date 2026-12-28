import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The live site is served from the root of majuth.com. A preview deploy is
// served from majuth.github.io/portfolio-site-3.0/, so it needs a prefix.
export default defineConfig({
  base: process.env.PREVIEW ? '/portfolio-site-3.0/' : '/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 800 },
});
