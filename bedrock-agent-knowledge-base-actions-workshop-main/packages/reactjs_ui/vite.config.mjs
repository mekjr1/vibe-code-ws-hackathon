import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), svgr()],
  server: {
    host: '0.0.0.0', // Bind to all interfaces for hosted environments
    port: 5173,      // Default Vite port
  },
  preview: {
    host: '0.0.0.0', // Also bind preview server to all interfaces
    port: 4173,      // Default Vite preview port
  }
})