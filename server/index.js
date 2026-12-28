// Kompyuterda ishga tushirish. Vercel'da buning o'rniga api/index.js ishlaydi
import express from 'express'
import { fileURLToPath } from 'node:url'
import { app } from './app.js'
import * as db from './db.js'
import { seed } from './seed.js'

const PORT = Number(process.env.PORT) || 4000, root = fileURLToPath(new URL('..', import.meta.url))
if (!db.CLOUD) { await db.schema(); await seed(db) }
if (process.argv.includes('--prod')) {
  app.use(express.static(root + 'dist'))
  app.use((_req, res) => res.sendFile('index.html', { root: root + 'dist' }))
} else {
  const { createServer } = await import('vite')
  app.use((await createServer({ root, server: { middlewareMode: true }, appType: 'spa' })).middlewares)
}
app.listen(PORT, '127.0.0.1', () => console.log(`SkyPort tayyor: http://localhost:${PORT}`))
