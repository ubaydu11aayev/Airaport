// A320 uchuvchilar kabinasi (FlightGear .ac) -> public/models/deck.glb. Pol y=0, old devor z=0, x o'ngga
import fs from 'node:fs'
import { readAC } from './ac3d.mjs'
import { writeGLB2 } from './gltf1.mjs'
const D = 'models-src/cabin/deck/', a = readAC(D + 'a320.flightdeck.ac'), G = {}, mats = {}, images = {}, parts = []
const X0 = -17.67, Y0 = -2.7
for (const p of a.parts) { if (p.name === 'Wall') continue; for (const t of p.tris) { const m = a.mats[t.m], k = p.tex && fs.existsSync(D + p.tex) ? 'tex-' + p.tex.replace(/\W/g, '') : 'mat-' + t.m; ((G[k] ||= { tex: p.tex && fs.existsSync(D + p.tex) ? p.tex : null, m, F: [] }).F).push(t.r.map((q) => { const v = p.v[q[0]]; return { p: [-v[2], v[1] - Y0, v[0] - X0], uv: [q[1], 1 - q[2]] } })) } }
for (const [k, g] of Object.entries(G)) {
  const tri = g.F.map((f) => { const [A, B, C] = f.map((v) => v.p), n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])], l = Math.hypot(...n); return l > 1e-10 && { f, n, u: n.map((x) => x / l) } }).filter(Boolean)
  const near = new Map(), key = (v) => v.map((x) => x.toFixed(3)).join(); for (const t of tri) for (const v of t.f) { const q = key(v.p); near.has(q) || near.set(q, []); near.get(q).push(t) }
  const pos = [], nor = [], uv = [], idx = []
  for (const t of tri) for (const v of t.f) { const s = [0, 0, 0]; for (const o of near.get(key(v.p))) if (o.u[0] * t.u[0] + o.u[1] * t.u[1] + o.u[2] * t.u[2] > 0.75) for (let c = 0; c < 3; c++) s[c] += o.n[c]; const l = Math.hypot(...s) || 1; idx.push(pos.length / 3); pos.push(...v.p); nor.push(...s.map((x) => x / l)); uv.push(...v.uv) }
  if (g.tex) images[k] = { data: fs.readFileSync(D + g.tex), mime: 'image/png' }
  mats[k] = { name: k, tex: g.tex ? k : null, color: g.tex ? [1, 1, 1, 1] : [...g.m.color.map((x) => x * 0.8), 1], opacity: 1 }
  parts.push({ name: k, mat: k, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) })
}
writeGLB2('public/models/deck.glb', { parts, mats, images }, fs); console.log(parts.map((p) => p.name + ':' + p.idx.length / 3).join(' '), fs.statSync('public/models/deck.glb').size)
