import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], define: { __POLL__: JSON.stringify(!!process.env.VERCEL) }, build: { chunkSizeWarningLimit: 900 } })
