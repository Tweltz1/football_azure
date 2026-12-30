import { defineConfig } from 'vite';

// Relative paths so the same build runs at weltzcraft.com/midnight/ and inside an iPhone app later.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200, sourcemap: false }, server: { fs: { allow: ['..'] } } }); // '..' for burple/shared/count.js
