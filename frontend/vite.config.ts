import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,                   // listen on all interfaces so Docker can expose the port
    port: 5173,
    watch: { usePolling: true },  // file-change detection that works inside Docker on Windows
  },
});