import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/chat': 'http://localhost:5000',
      '/student': 'http://localhost:5000',
      '/summary': 'http://localhost:5000',
      '/risk': 'http://localhost:5000',
      '/dashboard': 'http://localhost:5000',
      '/health': 'http://localhost:5000',
    }
  }
})