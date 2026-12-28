// models-src/*.glb (glTF 1.0) -> public/models/<tur>.glb (glTF 2.0): node tools/convert-models.mjs [tur...]
// Har bir uchburchak sinfga ajratiladi: skin, fin, wing, blue, nacelle, metal, dark, glass. Birlik: metr, burun z=0 da, y=0 fyuzelyaj o'qi.
import fs from 'node:fs'
import { AIRCRAFT } from '../shared/aircraft.js'
import { readGLB1, writeGLB2 } from './gltf1.mjs'

// e: manba faylidagi dvigatel o'qi [x, y, z old, z orqa, radius]
export const SRC = {
  a320neo: { f: 'a320', e: [6.27, 0.45, -4.3, 1.2, 1.12] },
  a321neo: { f: 'a321', e: [6.27, 0.3, -3.6, 1.7, 1.15] },
  a350: { f: 'a359', e: [10.4, 1.0, -6.6, 1.2, 2.0] },
  b737max: { f: 'b738', e: [5.15, -1.2, -6.27, -1.6, 1.0] }, b767: { f: 'b763', e: [7.75, 1.0, -4.5, 2.4, 1.42] },
  b777: { f: 'b773', e: [9.95, -3.0, -3.6, 5.1, 1.95] },
  b787: { f: 'b788', e: [9.75, 2.05, -8.1, 0, 2.0] },
  e190: { f: 'e190', e: [4.0, 0.35, -4.2, 0.6, 0.95] },
  atr72: { f: 'atr42', prop: true, stretch: [[-7.2, -4.9, 2.25], [2.6, 3.9, 2.25]] },
}
const DROP = /light|beacon|lenz|gear(?!d)|wheel|tire|tyre|strut|brake|cargo\dint|_in$|inside|interior(?!_00)|antennae_x|contrail|smoke/i
const lerp = (a, b, t) => a + (b - a) * t

function slices(tris, axis, lo, hi, n) { // uchburchaklarni tekislik bilan kesib, har kesimning chegarasini topadi
  const out = []
  for (let i = 0; i <= n; i++) {
    const c = lerp(lo, hi, i / n), s = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], n: 0 }
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], d = b[axis] - a[axis]
      if ((a[axis] - c) * (b[axis] - c) > 0 || Math.abs(d) < 1e-9) continue
      const u = (c - a[axis]) / d; for (let j = 0; j < 3; j++) { const v = a[j] + (b[j] - a[j]) * u; s.min[j] = Math.min(s.min[j], v); s.max[j] = Math.max(s.max[j], v) } s.n++
    }
    out.push(s.n ? s : null)
  }
  for (let i = 0; i <= n; i++) if (!out[i]) out[i] = out.slice(i).find(Boolean) || out.slice(0, i).reverse().find(Boolean)
  return (x) => { const f = Math.max(0, Math.min(n - 1e-6, ((x - lo) / (hi - lo)) * n)), i = f | 0, u = f - i, m = (p, q) => p.map((v, k) => lerp(v, q[k], u)); return { min: m(out[i].min, out[i + 1].min), max: m(out[i].max, out[i + 1].max) } }
}
const trisOf = (p) => { const o = []; for (let i = 0; i < p.idx.length; i += 3) o.push([0, 1, 2].map((k) => { const v = p.idx[i + k] * 3; return [p.pos[v], p.pos[v + 1], p.pos[v + 2]] })); return o }

export function convert(type) {
  const A = AIRCRAFT[type], C = SRC[type], m = readGLB1(`models-src/${C.f}.glb`)
  if (C.stretch) for (const p of m.parts) for (let i = 2; i < p.pos.length; i += 3) { let z = p.pos[i], add = 0; for (const [a, b, d] of C.stretch) { const mid = z < 0 && b < 0; if (mid) add -= d * Math.max(0, Math.min(1, (b - z) / (b - a))); else if (a > 0) add += d * Math.max(0, Math.min(1, (z - a) / (b - a))) } p.pos[i] = z + add }
  for (const p of m.parts) { p.min = [1e9, 1e9, 1e9]; p.max = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.pos.length; i++) { const k = i % 3; p.min[k] = Math.min(p.min[k], p.pos[i]); p.max[k] = Math.max(p.max[k], p.pos[i]) } p.area = p.idx.length }
  const zmin = Math.min(...m.parts.map((p) => p.min[2])), zmax = Math.max(...m.parts.map((p) => p.max[2])), Z = zmax - zmin
  // asosiy fyuzelyaj: uzun va tor qism
  const main = m.parts.filter((p) => p.max[2] - p.min[2] > Z * 0.8 && p.max[0] - p.min[0] < A.rx * 2.6 && p.idx.length > 1500).sort((a, b) => b.idx.length - a.idx.length)[0]
  if (!main) throw new Error(type + ': fyuzelyaj topilmadi')
  const mt = trisOf(main), q0 = C.prop ? 0.29 : 0.2, at = slices(mt, 2, main.min[2] + Z * (q0 - 0.02), main.min[2] + Z * (q0 + 0.02), 4)(main.min[2] + Z * q0)
  const cx = (at.min[0] + at.max[0]) / 2, cy = (at.min[1] + at.max[1]) / 2, k = A.L / Z
  const N = (v) => [(v[0] - cx) * k, (v[1] - cy) * k, (v[2] - zmin) * k]
  const sx = (A.rx * 2) / ((at.max[0] - at.min[0]) * k) // tekshirish uchun: eni mos kelishi
  const noseT = m.parts.filter((p) => p !== main && p.max[2] < zmin + Z * 0.08 && p.max[0] - p.min[0] < A.rx * 2).flatMap((p) => trisOf(p).map((t) => t.map(N)))
  const mainT = [...mt.map((t) => t.map(N)), ...noseT], mz0 = main.min[2], mz1 = main.max[2], z0 = 0, z1 = (mz1 - zmin) * k
  const sec = slices(mainT, 2, z0 + 0.02, z1 - 0.02, 160)
  const S = (z) => { const s = sec(z), hx = Math.max(0.05, (s.max[0] - s.min[0]) / 2); let hy = Math.max(0.05, (s.max[1] - s.min[1]) / 2), c = (s.max[1] + s.min[1]) / 2; if (hy > hx * 1.12) { hy = hx * 1.04; c = s.min[1] + hy } return { hx, hy, cy: c } }
  const R = (v) => { const s = S(v[2]); return Math.hypot(v[0] / s.hx, (v[1] - s.cy) / s.hy) }
  const half = Math.max(...m.parts.map((p) => Math.max(Math.abs(N(p.max)[0]), Math.abs(N(p.min)[0]))))
  const e = C.e && { x: C.e[0] * k, y: (C.e[1] - cy) * k, z0: (C.e[2] - zmin) * k, z1: (C.e[3] - zmin) * k, r: C.e[4] * k }
  if (!C.e && !C.prop) throw new Error('dvigatel')
  const cls = {}, put = (c, p, i, v3) => { (cls[c] ||= []).push({ p, i, v: v3 }) }
  let dropped = 0
  for (const p of m.parts) {
    const M = m.mats[p.mat] || { name: '', color: [1, 1, 1, 1] }, id = p.name + ' ' + M.name, T = trisOf(p).map((t) => t.map(N))
    if (DROP.test(p.name) && p !== main) { dropped += T.length; continue }
    const inside = p !== main && T.every((t) => t.every((v) => R(v) < 0.93 && v[2] > A.L * 0.02 && v[2] < A.L * 0.9 && v[1] < A.ry))
    if (inside) { dropped += T.length; continue }
    const glassy = p !== main && p.max[2] < zmin + Z * 0.13 && /glass|windshield|windows|cockpitw/i.test(id) && !/metal|frame|bars/i.test(id)
    const dark = M.color.slice(0, 3).reduce((a, b) => a + b) < 0.6 && !M.tex
    T.forEach((t, i) => {
      const c = [0, 1, 2].map((j) => (t[0][j] + t[1][j] + t[2][j]) / 3), ax = Math.abs(c[0]), r = t.map(R), s = S(c[2])
      let K
      const door = /door|dr\b|^Pass|Cargo/i.test(p.name) || (C.prop && (c[2] < 8.5 || c[2] > 17.5))
      if (glassy) K = 'glass'
      else if (p === main || (r.every((q) => q > 0.9 && q < 1.09) && c[2] < A.L * 0.93)) K = c[1] > s.cy + s.hy * 1.12 && c[2] > A.L * 0.6 && ax < 0.7 ? 'fin' : 'skin'
      else if (c[2] < A.L * 0.13 && r.every((q) => q < 1.12)) K = /frame|bars|metal/i.test(id) ? 'metal' : 'skin'
      else if (e && t.every((v) => Math.hypot(Math.abs(v[0]) - e.x, v[1] - e.y) < e.r * 1.22 && v[2] > e.z0 - 0.6 && v[2] < e.z1 + 1.6)) K = /fan|blade|cone(?!turb)|middle/i.test(p.name) && !/case|capa/i.test(p.name) && c[2] < e.z0 + (e.z1 - e.z0) * 0.5 ? 'fan' : /black|rubber/i.test(M.name) || dark ? 'dark' : /chrome|silver|alum|nozzle|exhaust|casing|core/i.test(id) ? 'metal' : 'nacelle'
      else if (c[2] > A.L * 0.62 && ax < 0.55 && c[1] > s.cy + s.hy * 0.8) K = 'fin'
      else if (/winglet/i.test(p.name) && ax > half * 0.955) K = 'blue'
      else if (door && c[2] < A.L * 0.9 && r.every((q) => q > 0.8 && q < 1.25)) K = 'skin'
      else if (dark) K = 'dark'
      else if (/prop/i.test(p.name)) K = 'prop'
      else if (C.prop && /nacelle|misc/i.test(p.name) && Math.abs(ax - 4) < 0.75) K = 'nacelle'
      else if (r.every((q) => q < 1.45) && c[1] < s.cy) K = 'belly'
      else if (r.every((q) => q < 0.96)) { dropped++; return }
      else K = c[2] > A.L * 0.76 ? 'tail' : 'wing'
      put(K, p, i, t)
    })
  }
  const finS = slices(cls.fin.map((o) => o.v), 1, A.ry * 1.15, Math.max(...cls.fin.flatMap((o) => o.v.map((v) => v[1]))) - 0.05, 24), fy1 = Math.max(...cls.fin.flatMap((o) => o.v.map((v) => v[1])))
  const parts = [], images = {}, mats = {}
  for (const [K, list] of Object.entries(cls)) {
    if (K === 'fan' || K === 'prop') continue
    const groups = {}; for (const o of list) { const tex = K === 'wing' || K === 'tail' ? m.mats[o.p.mat]?.tex || '' : ''; (groups[tex] ||= []).push(o) }
    for (const [tex, L] of Object.entries(groups)) {
      const pos = [], nor = [], uv = [], idx = [], map = new Map()
      for (const { p, i, v } of L) {
        const face = [0, 1, 2].map((q) => p.idx[i * 3 + q]); let U
        // uchburchak yo'nalishi va normallarini moslash (manbada ba'zilari teskari)
        const a = v[0], b = v[1], c = v[2], g = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
        const nv = face.map((q) => (p.nor ? [p.nor[q * 3], p.nor[q * 3 + 1], p.nor[q * 3 + 2]] : g.map((x) => x / (Math.hypot(...g) || 1)))), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2]
        if (K === 'skin') { const out = v.map((w) => { const s = S(w[2]); return [w[0] / s.hx, (w[1] - s.cy) / s.hy, w[2] < 0.4 ? -1 : 0] }); nv.forEach((n, j) => { if (dot(n, out[j]) < 0) nv[j] = n.map((x) => -x) }) }
        const flip = dot(g, [0, 1, 2].map((j) => nv[0][j] + nv[1][j] + nv[2][j])) < 0
        if (K === 'skin') { U = v.map((w) => { const s = S(w[2]); let a = Math.atan2(w[0] / s.hx, -(w[1] - s.cy) / s.hy) / (2 * Math.PI); if (a < 0) a += 1; return [w[2] / A.L, a] }); const as = U.map((u) => u[1]); if (Math.max(...as) - Math.min(...as) > 0.5) U.forEach((u) => { if (u[1] < 0.5) u[1] += 1 }) }
        else if (K === 'fin') U = v.map((w) => { const s = finS(w[1]), d = Math.max(0.3, s.max[2] - s.min[2]); return [(w[2] - s.min[2]) / d, (w[1] - A.ry * 0.9) / (fy1 - A.ry * 0.9)] })
        else if (K === 'nacelle' && e) U = v.map((w) => [(w[2] - e.z0) / (e.z1 - e.z0), Math.atan2(w[1] - e.y, Math.abs(w[0]) - e.x) / (2 * Math.PI) + 0.5])
        else U = face.map((q) => (p.uv ? [p.uv[q * 2], p.uv[q * 2 + 1]] : [0, 0]))
        for (const j of flip ? [0, 2, 1] : [0, 1, 2]) {
          const n = nv[j], key = [...v[j], ...U[j]].map((x) => x.toFixed(3)).join() + n.map((x) => x.toFixed(2)).join()
          let at = map.get(key); if (at === undefined) { at = pos.length / 3; map.set(key, at); pos.push(...v[j]); nor.push(...n); uv.push(...U[j]) } idx.push(at)
        }
      }
      const mat = K + tex; mats[mat] = { name: K, tex: tex && m.images[tex] ? tex : null, color: [1, 1, 1, 1], opacity: 1 }; if (tex && m.images[tex]) images[tex] = m.images[tex]
      parts.push({ name: K, mat, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) })
    }
  }
  fs.mkdirSync('public/models', { recursive: true }); writeGLB2(`public/models/${type}.glb`, { parts, mats, images }, fs)
  let tip = [0, 0, 0]; for (const o of [...(cls.wing || []), ...(cls.blue || [])]) for (const v of o.v) if (v[0] > tip[0] && v[2] < A.L * 0.8) tip = v
  const end = S(A.L * 0.985), f3 = (x) => +x.toFixed(3)
  const props = C.prop && cls.prop.filter((o) => o.v[0][0] > 0).flatMap((o) => o.v), mid = (j) => (Math.min(...props.map((v) => v[j])) + Math.max(...props.map((v) => v[j]))) / 2
  const fan = cls.fan?.flatMap((o) => o.v).filter((v) => v[0] > 0), fz = fan && Math.min(...fan.map((v) => v[2]))
  console.log(type.padEnd(8), 'k', k.toFixed(3), 'en', (1 / sx).toFixed(2), Object.entries(cls).map(([a, b]) => a + ':' + b.length).join(' '), 'tashlandi', dropped, 'MB', (fs.statSync(`public/models/${type}.glb`).size / 1e6).toFixed(2))
  return { span: f3(half * 2), tip: tip.map(f3), tail: f3(end.cy), nose: Array.from({ length: 9 }, (_, i) => { const s = S(0.3 + i * 0.5); return [f3(s.cy), f3(s.hx), f3(s.hy)] }), eng: C.prop ? { x: f3(mid(0)), y: f3(mid(1)), z: f3(mid(2)), prop: f3((Math.max(...props.map((v) => v[1])) - Math.min(...props.map((v) => v[1]))) / 2) } : { x: f3(e.x), y: f3(e.y), z: f3(e.z0), len: f3(e.z1 - e.z0), r: f3(e.r), fan: fz != null && fan.length ? f3(fz) : null } }
}
const want = process.argv.slice(2), file = 'src/three/models.json', info = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}
for (const t of want.length ? want : Object.keys(SRC)) try { info[t] = convert(t) } catch (x) { console.log(t, 'XATO', x.message) }
fs.writeFileSync(file, JSON.stringify(info, null, 1))
