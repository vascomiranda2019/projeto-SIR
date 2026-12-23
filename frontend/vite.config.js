import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte()],
  server: {
    proxy: {
      '/api': process.env.VIANA_API_TARGET || 'https://vianaunbound.onrender.com'
    }
  }
})
