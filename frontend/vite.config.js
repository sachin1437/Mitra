import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'

const page = (file) => resolve(import.meta.dirname, file)

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': page('src') },
  },
  build: {
    assetsInlineLimit: 0, // our Content-Security-Policy blocks data: fonts
    rollupOptions: {
      input: {
        main: page('index.html'),
        chat: page('src/chat/app.html'),
        ar: page('src/chat/ar.html'),
      },
    },
  },
})
