import { defineConfig } from 'vite';

// Relative paths so the same build runs at weltzcraft.com/lakebound/ and inside the iPhone app.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200, sourcemap: false },
});
