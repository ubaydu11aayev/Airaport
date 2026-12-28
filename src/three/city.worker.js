// OpenStreetMap (OpenFreeMap) bo'lagini 3D binolar va ko'cha xaritasiga aylantiradi
import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { ShapeUtils, Vector2 } from 'three'

let base
const url = async (z, x, y) => { base ||= fetch('https://tiles.openfreemap.org/planet').then((r) => r.json()).then((j) => j.tiles[0]); return (await base).replace('{z}', z).replace('{x}', x).replace('{y}', y) }
const area = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j].x - r[i].x) * (r[i].y + r[j].y); return a / 2 }
const polys = (f) => { const out = []; let sign = 0; for (const r of f.loadGeometry()) { if (r.length > 3 && r[0].x === r.at(-1).x && r[0].y === r.at(-1).y) r.pop(); if (r.length < 3) continue; const a = area(r); if (!a) continue; sign ||= Math.sign(a); if (Math.sign(a) === sign) out.push([r]); else out.at(-1)?.push(r) } return out }
const each = (t, n, fn) => { const l = t.layers[n]; if (l) for (let i = 0; i < l.length; i++) fn(l.feature(i), l.extent) }

function paint(t, px, m, sun, sites) { // m: metr / bo'lak
  const c = new OffscreenCanvas(px, px), g = c.getContext('2d', { willReadFrequently: true }), k = px / m
  const path = (rings, e, close) => { g.beginPath(); for (const r of rings) { r.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p.x / e) * px, (p.y / e) * px)); if (close) g.closePath() } }
  const fill = (n, pick) => each(t, n, (f, e) => { const s = f.type === 3 && pick(f.properties); if (s) { path(f.loadGeometry(), e, true); g.fillStyle = s; g.fill('evenodd') } })
  fill('landuse', (p) => ({ residential: 'rgba(196,186,170,.30)', commercial: 'rgba(200,190,176,.35)', industrial: 'rgba(170,166,160,.35)', cemetery: 'rgba(110,132,92,.5)', stadium: 'rgba(96,140,82,.7)', pitch: 'rgba(86,142,74,.85)', school: 'rgba(196,182,158,.4)' })[p.class])
  fill('landcover', (p) => ({ wood: 'rgba(62,92,52,.72)', grass: 'rgba(112,140,84,.62)', farmland: 'rgba(150,150,98,.2)', sand: 'rgba(212,196,150,.5)' })[p.class])
  fill('park', () => 'rgba(82,118,64,.55)')
  let trees = 7000
  // daraxtlar: yashil joylarga sochilgan tojlar
  each(t, 'landcover', (f, e) => { if (f.type !== 3 || !/wood|grass/.test(f.properties.class)) return; const b = f.bbox ? f.bbox() : [0, 0, e, e], w = (b[2] - b[0]) / e, h = (b[3] - b[1]) / e; if (trees <= 0) return; path(f.loadGeometry(), e, true); g.save(); g.clip('evenodd'); const n = Math.min(700, trees, (w * h * m * m) / (f.properties.class === 'wood' ? 70 : 420)); trees -= n; for (let i = 0; i < n; i++) { const x = (b[0] / e + Math.random() * w) * px, y = (b[1] / e + Math.random() * h) * px, r = (2 + Math.random() * 3) * k; g.fillStyle = 'rgba(20,34,16,.4)'; g.beginPath(); g.arc(x - sun[0] * r, y - sun[1] * r, r, 0, 7); g.fill(); g.fillStyle = `rgb(${48 + Math.random() * 34 | 0},${74 + Math.random() * 40 | 0},${36 + Math.random() * 20 | 0})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() } g.restore() })
  fill('water', () => '#35566a')
  each(t, 'waterway', (f, e) => { if (f.type === 2) { path(f.loadGeometry(), e); g.strokeStyle = '#3d6073'; g.lineWidth = Math.max(1, (f.properties.class === 'river' ? 18 : f.properties.class === 'canal' ? 9 : 3) * k); g.stroke() } })
  fill('aeroway', (p) => ({ aerodrome: null, apron: '#9a9a96', runway: '#55585a', taxiway: '#85868a' })[p.class])
  const W = { motorway: 24, trunk: 21, primary: 17, secondary: 13, tertiary: 10, minor: 6.5, service: 3.6, track: 2.5, path: 1.6, rail: 3 }, roads = []
  each(t, 'transportation', (f, e) => { const w = W[f.properties.class]; if (f.type === 2 && w && f.properties.brunnel !== 'tunnel') roads.push([w * (f.properties.ramp || (f.properties.oneway && w > 12) ? 0.62 : 1), f.properties.class, f.loadGeometry(), e]) })
  each(t, 'aeroway', (f, e) => { if (f.type === 2) roads.push([f.properties.class === 'runway' ? 48 : 20, f.properties.class, f.loadGeometry(), e]) })
  roads.sort((a, b) => a[0] - b[0]); g.lineJoin = g.lineCap = 'round'
  for (const [w, c, l, e] of roads) { path(l, e); g.strokeStyle = c === 'rail' ? '#6b6258' : c === 'path' || c === 'track' ? 'rgba(186,172,146,.8)' : 'rgba(196,192,184,.9)'; g.lineWidth = Math.max(0.8, (w + (w > 5 ? 2.6 : 0)) * k); g.stroke() }
  for (const [w, c, l, e] of roads) if (w > 3 && c !== 'rail') { path(l, e); g.strokeStyle = w > 12 ? '#55585b' : '#676a6c'; g.lineWidth = Math.max(0.7, w * k); g.stroke() }
  g.lineCap = 'butt'; for (const [w, c, l, e] of roads) if (w >= 10 && c !== 'rail') { path(l, e); g.setLineDash(c === 'runway' ? [30 * k, 20 * k] : [5 * k, 7 * k]); g.strokeStyle = 'rgba(240,238,228,.85)'; g.lineWidth = Math.max(0.5, (c === 'runway' ? 0.9 : 0.35) * k); g.stroke() }
  g.setLineDash([])
  // mashinalar
  for (const [w, c, l, e] of roads) if (w >= 6 && !/rail|way$/.test(c.replace('motorway', 'm'))) for (const r of l) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], dx = ((b.x - a.x) / e) * m, dy = ((b.y - a.y) / e) * m, L = Math.hypot(dx, dy); for (let d = Math.random() * 60; d < L; d += (w > 12 ? 26 : 70) + Math.random() * 60) { const q = d / L, s = (Math.random() < 0.5 ? 1 : -1) * w * (0.16 + Math.random() * 0.16); g.save(); g.translate(((a.x / e) * m + dx * q - (dy / L) * s) * k, ((a.y / e) * m + dy * q + (dx / L) * s) * k); g.rotate(Math.atan2(dy, dx)); g.fillStyle = ['#f4f4f2', '#f4f4f2', '#e8e8e6', '#1f2326', '#8d9296', '#9c2f28', '#2f4f79'][Math.random() * 7 | 0]; g.fillRect(-2.2 * k, -0.95 * k, 4.4 * k, 1.9 * k); g.restore() } }
  // bino soyalari
  g.fillStyle = 'rgba(14,20,30,.42)'; g.beginPath()
  for (const s of sites) { const len = Math.min(140, s.h * sun[2]), n = Math.max(1, Math.ceil(len / 9)); for (let i = 0; i <= n; i++) { const ox = (-sun[0] * len * i) / n * k, oy = (-sun[1] * len * i) / n * k; s.r.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](p.x * px + ox, p.y * px + oy)); g.closePath() } }
  g.fill('nonzero'); return c.transferToImageBitmap()
}

self.onmessage = async ({ data: { id, z, x, y, m, sun, px, min } }) => {
  try {
    const r = await fetch(await url(z, x, y), { signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error(r.status)
    const t = new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))), P = [], N = [], U = [], B = [], sites = []
    each(t, 'building', (f, e) => {
      const p = f.properties, h = Math.max(3, p.render_height || 5), h0 = p.render_min_height || 0; if (p.hide_3d) return
      for (const rings of polys(f)) {
        const q = rings.map((R) => R.map((v) => new Vector2(v.x / e, v.y / e))), o = q[0]; let cx = 0, cy = 0; for (const v of o) { cx += v.x; cy += v.y } cx /= o.length; cy /= o.length
        if (cx < 0 || cx >= 1 || cy < 0 || cy >= 1) continue
        const A = Math.abs(ShapeUtils.area(o)) * m * m; if (A < min && h < 15) continue
        const seed = Math.abs(Math.sin(cx * 91.7 + cy * 173.3 + x + y) * 43758.5) % 1, put = (vx, vy, vz, nx, ny, nz, u, v) => { P.push(vx, vy, vz); N.push(nx * 127, ny * 127, nz * 127, 0); U.push(u, v); B.push(cx, cy, seed, h) }
        if (h > 5) sites.push({ r: o, h })
        if (ShapeUtils.isClockWise(o)) o.reverse(); for (const w of q.slice(1)) if (!ShapeUtils.isClockWise(w)) w.reverse()
        const bot = h0 ? h0 : -7
        for (const R of q) { let run = 0; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = (b.x - a.x) * m, dz = (b.y - a.y) * m, L = Math.hypot(dx, dz); if (L < 0.2) continue; const nx = dz / L, nz = -dx / L; const W = [[a, bot, run], [a, h, run], [b, h, run + L], [a, bot, run], [b, h, run + L], [b, bot, run + L]]; for (const [v, yy, u] of W) put(v.x, yy, v.y, nx, 0, nz, u, yy); run += L } }
        const all = q.flat(); for (const [a, b, c] of ShapeUtils.triangulateShape(o, q.slice(1))) for (const i of [a, c, b]) put(all[i].x, h, all[i].y, 0, 1, 0, all[i].x * m, all[i].y * m)
      }
    })
    const img = paint(t, px, m, sun, sites), pos = Float32Array.from(P), nor = Int8Array.from(N), uv = Float32Array.from(U), b = Float32Array.from(B)
    self.postMessage({ id, pos, nor, uv, b, img, n: sites.length }, [pos.buffer, nor.buffer, uv.buffer, b.buffer, img])
  } catch (e) { self.postMessage({ id, error: String(e.message || e) }) }
}
