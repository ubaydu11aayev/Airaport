// models-src/cabin (AC3D) dan bitta o'rindiqni ajratib, public/models/cabin.glb ga yozadi
import fs from 'node:fs'
import { readAC } from './ac3d.mjs'
import { writeGLB2 } from './gltf1.mjs'
const files = { e: readAC('models-src/cabin/e190/erj190-cabin.ac'), a: readAC('models-src/cabin/a320/a320.interior.ac') }
// oyna: manbadagi [x0,x1,z0,z1]; markaz va pol
export const PICK = {
  eco: { f: 'e', box: [8.95, 9.99, 0.235, 0.825], at: [9.47, 0.0, 0.53], drop: /fuselage|floor|carpet|^Bins|cylinder|light/i },
  biz: { f: 'a', box: [9.86, 10.62, 0.42, 1.09], at: [10.17, -0.49, 0.755], drop: /cabin|floor|door|gear|bins/i },
}
const parts = [], mats = {}, list = process.argv.includes('--list')
for (const [name, P] of Object.entries(PICK)) {
  const [x0, x1, z0, z1] = P.box, groups = {}
  for (const p of files[P.f].parts) {
    if (P.drop.test(p.name)) continue
    const lo = [0, 2].map((c) => Math.min(...p.v.map((v) => v[c]))), hi = [0, 2].map((c) => Math.max(...p.v.map((v) => v[c]))), mx = (lo[0] + hi[0]) / 2, mz = (lo[1] + hi[1]) / 2
    // kichik qism: markazi oynada bo'lsa butunligicha olinadi
    const whole = P.f === 'e' && hi[0] - lo[0] < 1.1 && hi[1] - lo[1] < 0.75
    const T = whole ? (mx > 9.1 && mx < 9.95 && mz > z0 && mz < z1 ? p.tris : []) : P.f === 'e' && hi[1] - lo[1] < 0.75 ? [] : p.tris.filter((t) => t.r.every((q) => { const v = p.v[q[0]]; return v[0] > x0 && v[0] < x1 && v[2] > z0 && v[2] < z1 && v[1] < P.at[1] + 1.6 }))
    if (!T.length) continue
    if (list) console.log(name, p.name, p.tex, T.length, 'm' + T[0].m, files[P.f].mats[T[0].m]?.color)
    const M = files[P.f].mats[T[0].m]?.name || '', k = /seat\.png|fabric/i.test(p.tex || '') ? 'fabric' : /ife/i.test(p.tex || '') ? 'screen' : /tray/i.test(p.name + M) ? 'tray' : /arm/i.test(p.name) ? 'shell' : /support/i.test(M) || !p.tex ? 'metal' : 'shell'
    const cov = (t) => k === 'fabric' && P.f === 'e' && t.r.every((q) => q[1] > 0.3 && q[1] < 0.7 && 1 - q[2] < 0.24 && 1 - q[2] > -0.01) // bosh qismidagi oq mato
    const c = T.filter(cov); if (c.length) (groups.cover ||= []).push([p, c])
    ;(groups[k] ||= []).push([p, T.filter((t) => !cov(t))])
  }
  for (const [k, G] of Object.entries(groups)) {
    const pos = [], uv = [], nor = [], idx = [], F = []
    for (const [p, T] of G) for (const t of T) { const v = t.r.map((q) => { const a = p.v[q[0]]; return [-(a[2] - P.at[2]), a[1] - P.at[1], a[0] - P.at[0]] }), a = v[0], b = v[1], c = v[2]; const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], l = Math.hypot(...n); if (l > 1e-9) F.push({ v, uv: t.r.map((q) => [q[1], 1 - q[2]]), n, u: n.map((x) => x / l) }) }
    // 50 gradusdan yumshoq burchaklarda normallar silliqlanadi
    const near = new Map(), key = (v) => v.map((x) => x.toFixed(3)).join(); F.forEach((f) => f.v.forEach((v) => { const q = key(v); near.has(q) || near.set(q, []); near.get(q).push(f) }))
    const map = new Map()
    for (const f of F) f.v.forEach((v, j) => { const s = [0, 0, 0]; for (const g of near.get(key(v))) if (g.u[0] * f.u[0] + g.u[1] * f.u[1] + g.u[2] * f.u[2] > 0.64) for (let c = 0; c < 3; c++) s[c] += g.n[c]; const l = Math.hypot(...s) || 1, n = s.map((x) => x / l), id = key(v) + n.map((x) => x.toFixed(2)) + f.uv[j].map((x) => x.toFixed(3)); let i = map.get(id); if (i === undefined) { i = pos.length / 3; map.set(id, i); pos.push(...v); nor.push(...n); uv.push(...f.uv[j]) } idx.push(i) })
    const m = name + '-' + k; mats[m] = { name: m, tex: null, color: k === 'fabric' ? [0.15, 0.4, 0.55, 1] : k === 'screen' ? [0.05, 0.1, 0.2, 1] : k === 'metal' ? [0.7, 0.72, 0.74, 1] : [0.8, 0.8, 0.8, 1], opacity: 1 }
    const mm = [0, 1, 2].map((c) => { const q = pos.filter((_, i) => i % 3 === c); return [Math.min(...q), Math.max(...q)].map((x) => x.toFixed(2)).join('..') }); console.log(m, F.length, 'uch', mm.join(' '))
    parts.push({ name: m, mat: m, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) })
  }
}
writeGLB2('public/models/cabin.glb', { parts, mats, images: {} }, fs); console.log(fs.statSync('public/models/cabin.glb').size)
