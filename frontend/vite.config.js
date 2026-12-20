import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // listen on LAN so your phone can reach it
    port: 5173,
    allowedHosts: true, // allow Tailscale / custom hostnames
  },
  preview: { host: true, port: 4173, allowedHosts: true },
});
