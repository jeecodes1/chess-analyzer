import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' makes every link relative, so the finished site works no matter
// which web address it is hosted at (GitHub Pages, Netlify, a sub-folder...).
export default defineConfig({
  plugins: [react()],
  base: './',
})
