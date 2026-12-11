import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base: './' — GitHub Pages yoki istalgan statik hostingda ishlashi uchun
export default defineConfig({
  base: './',
  plugins: [react()],
})
