import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import INFO from './models.json'
import { drawFlag, emblem, FLAG } from './flag.js'

const LOW = (navigator.deviceMemory || 8) < 8
const PAINT = '#f4f6f7', INK = '#0b3d5c', BELLY = '#b9c2c7'
const { lerp, clamp } = THREE.MathUtils
const smooth = (t) => t * t * (3 - 2 * t)
const texture = (c, flip = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.flipY = flip; return t }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }

function section(A, z) {
  const boeing = A.maker === 'Boeing', nose = A.rx * (boeing ? 3.5 : 3.2), tail = A.rx * 6.4
  let k = 1, cy = 0
  if (z < nose) { const u = 1 - z / nose; k = Math.pow(Math.max(0, 1 - Math.pow(u, boeing ? 2 : 2.25)), boeing ? 0.66 : 0.6); cy = -0.24 * A.ry * Math.pow(u, 1.7) }
  if (z > A.L - tail) { const u = (z - (A.L - tail)) / tail; k = 1 - 0.93 * Math.pow(u, 1.6); cy = A.ry * (1 - k) * 0.7 }
  return { k, cy }
}

// Bo'yoq: rang, yaltiroqlik va tunda yonadigan derazalar uchun uchta xarita
function livery(A, reg, panesOn = true) {
  const Q = LOW ? 0.5 : 1, W = 4096, H = 2048
  const [c, g] = canvas(W * Q, H * Q), [r, R] = canvas(W / 2 * Q, H / 2 * Q), [e, E] = canvas(W / 2 * Q, H / 2 * Q)
  g.scale(Q, Q); R.scale(Q / 2, Q / 2); E.scale(Q / 2, Q / 2)
  const sx = W / A.L, sy = H / (2 * Math.PI * A.ry)
  const row = (y, side) => { const t = Math.acos(clamp(-y / A.ry, -1, 1)) / (2 * Math.PI); return (side > 0 ? t : 1 - t) * H }
  g.fillStyle = PAINT; g.fillRect(0, 0, W, H); R.fillStyle = 'rgb(0,88,0)'; R.fillRect(0, 0, W, H); E.fillStyle = '#000'; E.fillRect(0, 0, W, H)
  const by = 0.112
  g.fillStyle = BELLY; g.fillRect(0, 0, W, H * by); g.fillRect(0, H * (1 - by), W, H * by)
  // dum tomonga ko'tariluvchi bayroq yo'llari
  const z0 = A.L - A.rx * (A.wing.high ? 5.4 : 7), bend = A.rx * 2.6
  for (const [col, off] of [[FLAG.blue, 0], [FLAG.red, 0.62], [FLAG.white, 0.71], [FLAG.red, 1.33], [FLAG.green, 1.42]]) {
    const x = (z0 + off * A.rx * 0.8) * sx, b = bend * sx
    g.fillStyle = col; g.beginPath(); g.moveTo(x + b, H / 2)
    g.bezierCurveTo(x + b * 0.7, H * 0.38, x + b * 0.15, H * 0.3, x - b * 0.55, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(x - b * 0.55, H)
    g.bezierCurveTo(x + b * 0.15, H * 0.7, x + b * 0.7, H * 0.62, x + b, H / 2); g.fill()
  }
  // panel choklari, parchinlar va yengil kir izlari
  for (let i = 0; i < 260; i++) { const x = (3 + Math.random() * (A.L - 6)) * sx, y = Math.random() * H, l = 60 + Math.random() * 260; const gr = g.createLinearGradient(x, 0, x + l, 0); gr.addColorStop(0, 'rgba(60,70,75,.05)'); gr.addColorStop(1, 'rgba(60,70,75,0)'); g.fillStyle = gr; g.fillRect(x, y, l, 2 + Math.random() * 7) }
  g.strokeStyle = 'rgba(38,56,66,.2)'; g.lineWidth = 1.4
  const seams = [0.06, 0.17, 0.33, 0.42, 0.58, 0.67, 0.83, 0.94]
  for (let z = A.rx * 2; z < A.L - 2; z += 2.65) { g.beginPath(); g.moveTo(z * sx, 0); g.lineTo(z * sx, H); g.stroke(); g.fillStyle = 'rgba(38,56,66,.10)'; for (let y = 0; y < H; y += 9) { g.fillRect(z * sx - 5, y, 1.6, 1.6); g.fillRect(z * sx + 4, y, 1.6, 1.6) } }
  for (const f of seams) { g.beginPath(); g.moveTo(A.rx * 1.6 * sx, f * H); g.lineTo(W, f * H); g.stroke() }
  const z1 = A.doors[0] + 0.9, z2 = A.doors.at(-1) - 0.8
  for (const s of [1, -1]) {
    let i = 0
    for (let z = z1; z < z2; z += A.win.pitch, i++) {
      if (A.doors.some((d) => Math.abs(d - z) < 0.8)) continue
      const w = A.win.a * 2 * sx, h = A.win.b * 2 * sy, x = z * sx - w / 2, y = row(A.win.y, s) - h / 2
      const rr = (G, p, col) => { G.fillStyle = col; G.beginPath(); G.roundRect(x - p, y - p, w + 2 * p, h + 2 * p, (w + 2 * p) * 0.46); G.fill() }
      rr(g, 5, '#8f9aa0'); rr(g, 3, '#d9dee0'); rr(g, 0, '#121c23')
      const shade = [0, 0, 0, 0.35, 0.6, 1][(i * 7 + (s > 0 ? 3 : 0)) % 6]
      if (shade) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, w * 0.46); g.clip(); g.fillStyle = '#cfd2cf'; g.fillRect(x, s < 0 ? y : y + h * (1 - shade), w, h * shade); g.restore() }
      rr(R, 0, 'rgb(0,18,0)'); if (shade < 1) { rr(E, 0, i % 5 ? '#ffd9a0' : '#ffe9c8') }
    }
    const door = (z, w, h, y0) => {
      const a = row(y0, s), b = row(Math.min(y0 + h, A.ry * 0.93), s), t = Math.min(a, b), d = Math.abs(a - b)
      g.strokeStyle = '#7c898f'; g.lineWidth = 3.5; g.beginPath(); g.roundRect((z - w / 2) * sx, t, w * sx, d, 14); g.stroke()
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect((z - w / 2) * sx + 4, t + 4, w * sx - 8, d - 8, 12); g.stroke()
      const wy = row(A.win.y + 0.12, s); g.fillStyle = '#121c23'; g.beginPath(); g.roundRect(z * sx - 8, wy - 9, 16, 18, 6); g.fill()
      g.fillStyle = '#57646b'; g.fillRect((z + w * 0.18) * sx, row(y0 + h * 0.45, s) - 3, w * 0.2 * sx, 6)
    }
    A.doors.forEach((z) => door(z, A.rx < 1.7 ? 0.76 : 1.02, 1.88, A.floor))
    A.exits.forEach((z) => door(z, 0.55, 0.95, -0.15))
    // yozuvlar: har ikki yonda bayroq sopi burun tomonda
    const put = (z, y, fn) => { g.save(); g.translate(z * sx, row(y, s)); g.scale(sx, sy); if (s > 0) g.rotate(Math.PI); fn(); g.restore() }
    const big = A.ry * 0.6, flagH = A.ry * 0.58, ty = A.win.y + A.win.b + 0.18 + big * 0.42
    put(A.doors[0] + 1.35, ty, () => { g.fillStyle = INK; g.font = `900 ${big}px "Overpass Variable",Arial`; g.textBaseline = 'middle'; g.textAlign = s > 0 ? 'right' : 'left'; g.fillText('SkyPort', 0, 0.04) })
    const fz = Math.max(A.doors[0] + 1.35 + big * 4.1, A.L * 0.33)
    put(fz + flagH, ty, () => { if (s > 0) g.scale(-1, 1); g.lineWidth = 0.02; drawFlag(g, -flagH, -flagH / 2, flagH * 2, flagH); g.lineWidth = 0.035; g.strokeStyle = 'rgba(20,40,50,.6)'; g.strokeRect(-flagH, -flagH / 2, flagH * 2, flagH) })
    put(fz + flagH * 2.4, ty, () => { g.fillStyle = INK; g.font = `700 ${flagH * 0.46}px "Overpass Variable",Arial`; g.textBaseline = 'middle'; g.textAlign = s > 0 ? 'right' : 'left'; g.fillText('O‘ZBEKISTON', 0, 0.02) })
    put(z0 - A.rx * 0.4, A.win.y - A.win.b - 0.42, () => { g.fillStyle = INK; g.font = `800 ${Math.min(0.46, A.ry * 0.2)}px "Overpass Variable",Arial`; g.textBaseline = 'middle'; g.textAlign = s > 0 ? 'left' : 'right'; g.fillText(reg, 0, 0) })
  }
  // kabina oynalari
  const k = Math.min(A.rx, 2.75) * (A.rx < 1.6 && !A.wing.high ? 0.82 : 1) * (A.maker === 'Boeing' ? 1.03 : 1), P = (G, pts, fill, line, lw) => { for (const s of [1, -1]) { G.beginPath(); pts.forEach(([z, d], i) => G[i ? 'lineTo' : 'moveTo'](z * k * sx, H / 2 + (s * d * H) / 360)); G.closePath(); if (fill) { G.fillStyle = fill; G.fill() } if (line) { G.strokeStyle = line; G.lineWidth = lw; G.lineJoin = 'round'; G.stroke() } } }
  const panes = [[[0.62, 2.4], [0.98, 2.4], [1.06, 36], [0.7, 47]], [[0.72, 50], [1.08, 39], [1.3, 51], [1.08, 72]], [[1.12, 72], [1.33, 53], [1.6, 60], [1.6, 74]]]
  if (panesOn && A.mask) P(g, [[0.55, 0], [1.05, 0], [1.13, 34], [1.38, 46], [1.78, 57], [1.8, 77], [1.05, 79], [0.6, 54]], '#0d1418')
  if (panesOn) for (const p of panes) { P(g, p, '#0c1418', A.mask ? '#2a353b' : '#6d7a80', 5); P(R, p, 'rgb(0,14,0)'); P(E, p, '#2a2418') }
  const map = texture(c, false), rough = new THREE.CanvasTexture(r), emi = texture(e, false); rough.flipY = false
  return { map, rough, emi }
}

function fuselage(A) {
  const zs = [], N = 88, nose = A.rx * 3.5
  for (let i = 0; i <= 38; i++) zs.push(nose * Math.pow(i / 38, 2))
  for (let i = 1; i <= 64; i++) zs.push(nose + ((A.L - nose) * i) / 64)
  const pos = [], uv = [], idx = [], M = N + 1
  for (const z of zs) { const { k, cy } = section(A, z); for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2; pos.push(Math.sin(a) * A.rx * k, cy - Math.cos(a) * A.ry * k, z); uv.push(z / A.L, j / N) } }
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * M + j, b = a + 1, c = a + M, d = c + 1; idx.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  const n = g.attributes.normal, v = new THREE.Vector3()
  for (let i = 0; i < zs.length; i++) { const a = i * M, b = a + N; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)); if (i === 0) v.set(0, 0, -1); v.normalize(); if (i === 0) for (let j = 0; j <= N; j++) n.setXYZ(j, 0, 0, -1); else { n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  return g
}

function loft(st, M = 22) {
  const prof = [], pos = [], uv = [], idx = []
  for (let i = 0; i <= M * 2; i++) {
    const s = i <= M ? 1 : -1, x = 0.5 * (1 + Math.cos((i / M) * Math.PI)), y = 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4)
    prof.push([x, s * y + 0.18 * x * (1 - x)])
  }
  const P = prof.length
  st.forEach((s, i) => prof.forEach(([x, y]) => { const h = y * s.c * s.t; pos.push(s.p[0] - Math.sin(s.r || 0) * h, s.p[1] + Math.cos(s.r || 0) * h, s.p[2] + x * s.c); uv.push(x, i / (st.length - 1)) }))
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < P - 1; j++) { const a = i * P + j, b = a + 1, c = a + P, d = c + 1; idx.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

function wingTexture() {
  const [c, g] = canvas(512, 2048); g.fillStyle = '#aeb8bd'; g.fillRect(0, 0, 512, 2048)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '40,55,62'},.035)`; g.fillRect(Math.random() * 512, Math.random() * 2048, 30 + Math.random() * 120, 1 + Math.random() * 5) }
  const sl = g.createLinearGradient(0, 0, 66, 0); sl.addColorStop(0, '#f2f5f6'); sl.addColorStop(1, '#ccd4d8'); g.fillStyle = sl; g.fillRect(0, 0, 60, 2048)
  const ln = (col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
  const dk = 'rgba(22,34,41,.75)', lt = 'rgba(22,34,41,.22)'
  ln(dk, 3, 61, 0, 61, 2048); ln(dk, 5, 362, 0, 362, 1900); ln(dk, 3, 300, 90, 300, 1330)
  for (const y of [40, 520, 1080, 1400, 1890]) ln(dk, 4, 362, y, 512, y)
  for (const y of [90, 270, 450, 640, 830, 1010, 1180, 1330]) ln(dk, 3, 300, y, 362, y)
  for (const y of [330, 700, 1060, 1420, 1780]) ln(dk, 2, 0, y, 61, y)
  for (let y = 70; y < 2020; y += 74) { ln(lt, 1.5, 64, y, 298, y); g.fillStyle = 'rgba(22,34,41,.18)'; for (let x = 66; x < 298; x += 9) g.fillRect(x, y + 5, 1.6, 1.6) }
  ln(lt, 1.5, 180, 0, 180, 2048); g.strokeStyle = 'rgba(180,40,30,.55)'; g.lineWidth = 3; g.strokeRect(96, 60, 176, 420)
  return texture(c)
}

// Kil butunlay bayroq ranglarida
function finTexture(w, h, taper) {
  const [c, g] = canvas(1024, 1024), S = 1024
  const band = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, S * (a + 0.06)); g.lineTo(S, S * (a - 0.06)); g.lineTo(S, S * (b - 0.06)); g.lineTo(0, S * (b + 0.06)); g.fill() }
  g.fillStyle = FLAG.blue; g.fillRect(0, 0, S, S)
  band(0.47, 0.49, FLAG.red); band(0.49, 0.68, FLAG.white); band(0.68, 0.7, FLAG.red); band(0.7, 1.2, FLAG.green)
  const chord = w * lerp(1, taper, 0.74); g.save(); g.scale(S / chord, S / h)
  const bh = Math.min(h * 0.27, chord * 0.33); emblem(g, chord * 0.2, h * 0.25, bh); g.restore()
  g.strokeStyle = 'rgba(10,30,40,.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(S * 0.7, 40); g.lineTo(S * 0.7, S); g.moveTo(S * 0.7, S * 0.5); g.lineTo(S, S * 0.5); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 26; g.beginPath(); g.moveTo(8, 0); g.lineTo(8, S); g.stroke()
  return texture(c)
}

function spinnerTexture() {
  const [c, g] = canvas(256, 256); g.fillStyle = '#23292d'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 20
  g.beginPath(); g.moveTo(20, 30); g.bezierCurveTo(120, 90, 170, 120, 215, 210); g.stroke(); return texture(c)
}

function fanGeometry(r, n) {
  const list = []
  for (let b = 0; b < n; b++) {
    const g = new THREE.PlaneGeometry(1, 1, 4, 7), p = g.attributes.position, a0 = (b / n) * Math.PI * 2
    for (let i = 0; i < p.count; i++) {
      const s = p.getX(i), u = p.getY(i) + 0.5, rad = lerp(0.25, 0.815, u) * r, tw = lerp(0.45, 1.12, u), c = r * lerp(0.2, 0.36, Math.sin(u * 2.4)), camber = (0.25 - s * s) * 0.09 * r
      const t = s * c * Math.sin(tw) + camber * Math.cos(tw) + Math.sin(u * Math.PI) * -0.05 * r, a = a0 + t / rad
      p.setXYZ(i, Math.cos(a) * rad, Math.sin(a) * rad, s * c * Math.cos(tw) - camber * Math.sin(tw))
    }
    list.push(g)
  }
  const m = mergeGeometries(list); m.computeVertexNormals(); list.forEach((g) => g.dispose()); return m
}

let glowTex
const glow = () => { if (glowTex) return glowTex; const [c, g] = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (glowTex = new THREE.CanvasTexture(c)) }

export function buildExterior(A, reg = 'UK-SP01', model, type) {
  if (model) return fromModel(A, reg, model, INFO[type])
  const root = new THREE.Group(), body = new THREE.Group(), wings = new THREE.Group(), spin = [], lights = []
  root.add(body, wings)
  const paint = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.08, ...o })
  const add = (parent, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m }
  const L = livery(A, reg), skin = paint({ map: L.map, roughness: 1, roughnessMap: L.rough, emissive: '#ffffff', emissiveMap: L.emi, emissiveIntensity: 0 })
  add(body, fuselage(A), skin)
  const DS = { side: THREE.DoubleSide }
  const wingMat = new THREE.MeshPhysicalMaterial({ map: wingTexture(), roughness: 0.42, metalness: 0.25, clearcoat: 0.3, clearcoatRoughness: 0.25, ...DS })
  const white = paint({ color: PAINT, ...DS }), blue = paint({ color: FLAG.blue, ...DS }), grey = paint({ color: BELLY, ...DS })
  const metal = new THREE.MeshStandardMaterial({ color: '#e3e6e8', metalness: 1, roughness: 0.16, ...DS })
  const hot = new THREE.MeshStandardMaterial({ color: '#8d8378', metalness: 0.95, roughness: 0.34, ...DS })
  const dark = new THREE.MeshStandardMaterial({ color: '#23292d', metalness: 0.55, roughness: 0.5, ...DS })
  const blade = new THREE.MeshStandardMaterial({ color: '#737e85', metalness: 0.9, roughness: 0.32, ...DS })
  const w = A.wing, tipT = w.tipType, bendA = tipT === 'curved' ? 1.18 : 1.4, bendR = tipT === 'curved' ? 1.7 : 0.55, bendU = tipT === 'curved' ? 0.62 : 0.35
  const ext = tipT ? bendR * Math.sin(bendA) + (1 - bendU) * 0.35 : 0, half = A.span / 2 - (tipT ? ext : w.high ? 0 : A.rx * 0.75)
  const wingAt = (x) => {
    const f = x / half, kf = 0.36, chord = f < kf ? lerp(w.root, w.kink, f / kf) : lerp(w.kink, w.tip, (f - kf) / (1 - kf))
    return { p: [x, w.y + x * w.dihedral + (w.high ? 0 : f * f * half * 0.05), w.z + x * w.sweep], c: chord, t: lerp(0.145, 0.095, f) }
  }
  const x0 = w.high ? 0 : A.rx * 0.9, st = []
  for (let i = 0; i <= 28; i++) st.push(wingAt(x0 + ((half - x0) * i) / 28))
  // 787, 777 va E2 dagi kabi qiyalangan uchlar
  if (!tipT && !w.high) { const e = wingAt(half), d = A.span / 2 - half; for (let i = 1; i <= 7; i++) { const u = i / 7; st.push({ p: [half + d * u, e.p[1] + d * u * 0.24 + u * u * 0.2, e.p[2] + d * (u * w.sweep + u * u * 0.62)], c: Math.max(0.12, e.c * (1 - u * u * 0.9) * (1 - u * 0.12)), t: 0.09 }) } }
  const wingGeo = loft(st), fanGeo = !A.eng.prop && fanGeometry(A.eng.r, A.maker === 'Boeing' && A.eng.r > 1.5 ? 18 : 20)
  const spinTex = spinnerTexture()

  for (const s of [1, -1]) {
    const side = new THREE.Group(); side.scale.x = s; wings.add(side)
    add(side, wingGeo, wingMat)
    if (tipT) {
      const e = wingAt(half), sh = []
      for (let i = 0; i <= 16; i++) {
        const u = i / 16, a = Math.min(1, u / bendU) * bendA, over = Math.max(0, (u - bendU) / (1 - bendU)), rise = Math.max(0.1, w.let - bendR * (1 - Math.cos(bendA)))
        sh.push({ p: [half + bendR * Math.sin(a) + over * (1 - bendU) * 0.35, e.p[1] + bendR * (1 - Math.cos(a)) + over * rise, e.p[2] + u * (tipT === 'curved' ? 2.6 : 1.75)], c: lerp(e.c, tipT === 'curved' ? 0.45 : 0.58, smooth(u)), t: 0.09, r: a })
      }
      add(side, loft(sh), blue)
      if (tipT === 'split') add(side, loft([0, 0.5, 1].map((u) => ({ p: [half + 0.25 + u * 0.5, e.p[1] - u * 1.05, e.p[2] + 0.35 + u * 0.95], c: lerp(1.05, 0.35, u), t: 0.09, r: -1.1 }))), blue)
    }
    if (!w.high) for (const f of [0.24, 0.42, 0.6, 0.77]) {
      const a = wingAt(half * f), g = new THREE.LatheGeometry([[0, -1], [0.45, -0.72], [0.85, -0.3], [1, 0.05], [0.8, 0.45], [0.35, 0.85], [0, 1]].map(([r, z]) => new THREE.Vector2(r, z)), 14); g.rotateX(Math.PI / 2)
      const m = add(side, g, wingMat); m.scale.set(0.15, 0.24, a.c * 0.38); m.position.set(a.p[0], a.p[1] - 0.2 - a.c * 0.012, a.p[2] + a.c * 0.88)
    }
    const e = A.eng, pod = new THREE.Group(); pod.position.set(e.x, e.y, e.z); side.add(pod)
    const lathe = (pts, mat, seg = 64) => { const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, z]) => new THREE.Vector2(r, z))).getPoints(pts.length * 5), seg); g.rotateX(Math.PI / 2); return add(pod, g, mat) }
    if (e.prop) {
      lathe([[0.12, -0.55], [0.34, -0.25], [0.42, 0.1], [0.56, 0.6], [0.6, 1.6], [0.52, 3], [0.3, 4.2], [0.05, 4.7]], white)
      const scoop = add(pod, new THREE.SphereGeometry(1, 20, 14), dark); scoop.scale.set(0.24, 0.1, 0.12); scoop.position.set(0, -0.4, 0.02)
      const prop = new THREE.Group(); prop.position.z = -0.3; pod.add(prop); spin.push(prop)
      const cone = new THREE.ConeGeometry(0.36, 0.75, 32, 6); cone.rotateX(-Math.PI / 2); cone.translate(0, 0, -0.3); add(prop, cone, blue)
      const bg = loft([[0.2, 0.18, 0.2], [0.55, 0.26, 0.12], [1, 0.34, 0.07], [e.prop * 0.8, 0.33, 0.055], [e.prop * 0.95, 0.24, 0.05], [e.prop, 0.1, 0.05]].map(([r, c, t]) => ({ p: [r, 0.03 * r, -c / 2], c, t })), 8), tipG = new THREE.BoxGeometry(0.16, 0.02, 0.3)
      for (let i = 0; i < 6; i++) { const b = add(prop, bg, dark); b.rotation.z = (i * Math.PI) / 3; const t = add(prop, tipG, white); t.position.set(Math.cos(b.rotation.z + 0.03) * e.prop * 0.9, Math.sin(b.rotation.z + 0.03) * e.prop * 0.9, 0); t.rotation.z = b.rotation.z }
    } else {
      const r = e.r, l = e.len
      lathe([[r * 0.81, 0.2], [r * 0.83, 0.04], [r * 0.875, -0.06], [r * 0.93, -0.05], [r * 0.985, 0.08], [r * 1.03, 0.36]], metal)
      const cowl = lathe([[r * 1.03, 0.36], [r * 1.09, l * 0.22], [r * 1.1, l * 0.4], [r * 1.02, l * 0.62], [r * 0.85, l * 0.82]], white)
      if (e.chevron) { const p = cowl.geometry.attributes.position, end = l * 0.76; for (let i = 0; i < p.count; i++) if (p.getZ(i) > end) { const an = (Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1) * 9, tri = Math.abs((an % 1) - 0.5) * 2; p.setZ(i, p.getZ(i) + ((p.getZ(i) - end) / (l * 0.06)) * (tri - 0.5) * 0.26) } }
      // gondola bo'ylab ko'k-oq-yashil halqa
      ;[[0.3, blue], [0.345, white], [0.37, paint({ color: FLAG.green, ...DS })]].forEach(([z, m], i) => { const g = new THREE.CylinderGeometry(r * 1.106, r * 1.106, l * [0.045, 0.025, 0.025][i], 64, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, l * z); add(pod, g, m) })
      lathe([[r * 0.81, 0.2], [r * 0.82, 0.6], [r * 0.835, 1.3]], dark)
      lathe([[r * 0.66, l * 0.6], [r * 0.6, l * 0.84], [r * 0.45, l * 1.0]], hot)
      lathe([[r * 0.31, l * 0.86], [r * 0.25, l * 1.03], [0.02, l * 1.22]], hot, 32)
      const back = add(pod, new THREE.CircleGeometry(r * 0.84, 48), dark); back.position.z = l * 0.78
      const back2 = add(pod, new THREE.CircleGeometry(r * 0.83, 40), new THREE.MeshBasicMaterial({ color: '#0a0e10', side: THREE.DoubleSide })); back2.position.z = 1.15
      const fan = new THREE.Group(); fan.position.z = 0.82; pod.add(fan); spin.push(fan); const fm = add(fan, fanGeo, blade); fm.castShadow = false
      const cg = new THREE.LatheGeometry([[0.001, -0.52], [0.1, -0.4], [0.19, -0.2], [0.26, 0.06]].map(([a, z]) => new THREE.Vector2(a * r, z * r)), 32); cg.rotateX(Math.PI / 2); add(fan, cg, new THREE.MeshStandardMaterial({ map: spinTex, roughness: 0.45, metalness: 0.3, ...DS }))
      const a = wingAt(e.x), V = (z, y) => new THREE.Vector2(z, y), py = new THREE.Shape([V(0.95, r * 0.98), V(l * 0.3, r * 1.22), V(a.p[2] - e.z + 0.5, a.p[1] - e.y + 0.08), V(a.p[2] - e.z + a.c * 0.72, a.p[1] - e.y - 0.12), V(l * 1.05, r * 0.42)])
      const pg = new THREE.ExtrudeGeometry(py, { depth: 0.2, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 4 }); pg.translate(0, 0, -0.1); pg.rotateY(-Math.PI / 2); add(pod, pg, white)
      const strake = add(pod, new THREE.BoxGeometry(0.02, r * 0.3, r * 0.75), white); strake.position.set(-r * 0.85, r * 0.86, l * 0.3); strake.rotation.z = 0.75
    }
    const big = A.rx / 1.975, hs = w.high ? 3.65 : 6.2 * Math.min(big, 1.62), hz = A.L - (w.high ? 2.9 : 5.3 * big), hy = w.high ? A.height - 2.9 : A.ry * 0.42
    add(body, loft([0, 0.33, 0.66, 0.95, 1].map((f) => ({ p: [hs * f, hy + (w.high ? 0 : hs * f * 0.1), hz + hs * f * (w.high ? 0.12 : 0.6)], c: lerp(w.high ? 1.7 : 3.9 * big, w.high ? 1 : 1.35 * big, f) * (f === 1 ? 0.75 : 1), t: 0.1 }))), wingMat).scale.x = s
  }
  const big = A.rx / 1.975, fh = A.height * (w.high ? 0.46 : 0.52), fz = A.L - (w.high ? 5.2 : 7.6 * big), fy = A.ry * 0.72, sw = w.high ? 0.55 : 0.82, rc = w.high ? 3.3 : 5.9 * big, tc = w.high ? 1.9 : 2.1 * big
  add(body, loft([0, 0.2, 0.4, 0.6, 0.8, 0.96, 1].map((f) => ({ p: [0, fy + fh * f, fz + fh * f * sw + (f === 1 ? 0.25 : 0)], c: lerp(rc, tc, f) * (f === 1 ? 0.84 : 1), t: f === 1 ? 0.05 : 0.1, r: Math.PI / 2 }))), paint({ map: finTexture(rc, fh, tc / rc), ...DS }))
  // kil oldidagi silliq o'tish
  add(body, loft([0, 1].map((f) => ({ p: [0, fy + 0.15 + f * fh * 0.2, fz - rc * 0.42 * (1 - f) + f * fh * 0.2 * sw], c: rc * (0.8 - f * 0.45), t: 0.075, r: Math.PI / 2 }))), paint({ color: FLAG.green, ...DS }))
  const bf = add(body, new THREE.SphereGeometry(1, 48, 28), w.high ? white : grey)
  if (w.high) { bf.scale.set(1.15, 0.45, 2.5); bf.position.set(0, A.ry - 0.02, w.z + 1.3); for (const s of [1, -1]) { const p = add(body, new THREE.SphereGeometry(1, 28, 18), grey); p.scale.set(0.5, 0.55, 2.3); p.position.set(s * 1.2, -A.ry * 0.75, w.z + 1.6) } } else { bf.scale.set(A.rx * 0.985, A.ry * 0.5, w.root * 0.84); bf.position.set(0, -A.ry * 0.68, w.z + w.root * 0.5) }
  // antennalar, yordamchi dvigatel chiqishi
  for (const [z, y] of [[0.2, 1], [0.47, 1], [0.29, -1], [0.62, -1]]) add(body, loft([0, 1].map((f) => ({ p: [0, y * (A.ry - 0.03 + f * 0.34), A.L * z + f * 0.22], c: 0.42 - f * 0.2, t: 0.12, r: Math.PI / 2 })), 8), white)
  const end = section(A, A.L), apu = add(body, new THREE.CircleGeometry(A.rx * end.k, 24), dark); apu.position.set(0, end.cy, A.L - 0.01)
  const apuR = add(body, new THREE.CylinderGeometry(A.rx * end.k * 1.01, A.rx * end.k * 1.35, 0.3, 24, 1, true).rotateX(Math.PI / 2), hot); apuR.position.set(0, end.cy, A.L - 0.12)

  // chiroqlar: navigatsiya, oq strob, qizil mayoq, qo'nish chiroqlari
  const tip = st.at(-1).p, lamp = (parent, pos, color, size, kind) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.position.set(...pos); m.scale.setScalar(size); parent.add(m); lights.push({ m, kind, size }) }
  const tz = tipT ? tip[2] + 0.2 : tip[2], tx = tip[0] + 0.12
  lamp(wings, [-tx, tip[1], tz], '#ff2415', 0.9, 'nav'); lamp(wings, [tx, tip[1], tz], '#17ff6a', 0.9, 'nav')
  lamp(wings, [-tx, tip[1], tz + 0.5], '#ffffff', 2.6, 'strobe'); lamp(wings, [tx, tip[1], tz + 0.5], '#ffffff', 2.6, 'strobe'); lamp(body, [0, end.cy, A.L + 0.12], '#ffffff', 0.7, 'nav')
  lamp(body, [0, A.ry + 0.16, A.L * 0.42], '#ff1c10', 2, 'beacon'); lamp(body, [0, -A.ry * (w.high ? 1 : 1.2) - 0.14, A.L * 0.42], '#ff1c10', 2, 'beacon')
  if (!w.high) for (const s of [1, -1]) { const a = wingAt(A.rx * 1.08); lamp(wings, [s * a.p[0], a.p[1] + 0.02, a.p[2] - 0.12], '#fff4dc', 1.1, 'land') }
  return { root, body, wings, spin, lights, skin }
}

function nacelleTexture() {
  const [c, g] = canvas(1024, 256); g.fillStyle = PAINT; g.fillRect(0, 0, 1024, 256)
  for (const [x, w, col] of [[300, 34, FLAG.blue], [334, 5, FLAG.red], [339, 24, FLAG.white], [363, 5, FLAG.red], [368, 24, FLAG.green]]) { g.fillStyle = col; g.fillRect(x, 0, w, 256) }
  g.fillStyle = 'rgba(30,45,55,.4)'; for (const x of [96, 470, 640]) g.fillRect(x, 0, 2.5, 256); g.fillStyle = '#dfe3e5'; g.fillRect(0, 0, 30, 256)
  const t = texture(c, false); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; return t
}

// Tayyor GLB geometriya (FlightGear) + yuqori aniqlikdagi bayroqli bo'yoq
function fromModel(A, reg, model, I) {
  const root = new THREE.Group(), body = new THREE.Group(), wings = new THREE.Group(), spin = [], lights = [], DS = { side: THREE.DoubleSide }
  root.add(body, wings)
  const paint = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.08, ...DS, ...o })
  const names = new Set(); model.traverse((o) => o.isMesh && names.add(o.name.split('_')[0]))
  const L = livery(A, reg, !names.has('glass')); for (const k in L) L[k].wrapT = THREE.RepeatWrapping
  const w = A.wing, big = A.rx / 1.975, fh = A.height * (w.high ? 0.46 : 0.52), rc = w.high ? 3.3 : 5.9 * big, tc = w.high ? 1.9 : 2.1 * big
  const skin = paint({ map: L.map, roughness: 1, roughnessMap: L.rough, emissive: '#ffffff', emissiveMap: L.emi, emissiveIntensity: 0 })
  const alu = { roughness: 0.4, metalness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.25 }
  const M = {
    skin, fin: paint({ map: finTexture(rc, fh, tc / rc) }), belly: paint({ color: BELLY }), blue: paint({ color: FLAG.blue }), nacelle: paint({ map: nacelleTexture() }),
    metal: new THREE.MeshStandardMaterial({ color: '#dfe3e5', metalness: 1, roughness: 0.2, ...DS }), dark: new THREE.MeshStandardMaterial({ color: '#23292d', metalness: 0.5, roughness: 0.5, ...DS }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#0a1116', roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...DS }),
  }
  const mesh = (parent, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m }
  model.traverse((o) => {
    if (!o.isMesh) return
    const k = o.name.split('_')[0]; let mat = M[k]
    if (!mat) { const map = o.material.map; if (map) map.anisotropy = 16; mat = paint({ ...alu, map, color: map ? '#cfd6da' : '#b7c0c5' }) }
    mesh(['skin', 'fin', 'glass', 'belly', 'tail'].includes(k) ? body : wings, o.geometry, mat)
  })
  const E = I.eng, blade = new THREE.MeshStandardMaterial({ color: '#737e85', metalness: 0.9, roughness: 0.32, ...DS }), spinTex = spinnerTexture()
  const fanGeo = !E.prop && fanGeometry(E.r * 0.98, A.maker === 'Boeing' && E.r > 1.5 ? 18 : 22)
  for (const s of [1, -1]) {
    const pod = new THREE.Group(); pod.position.set(s * E.x, E.y, E.z); wings.add(pod)
    if (E.prop) {
      const prop = new THREE.Group(); prop.position.z = 0; pod.add(prop); spin.push(prop)
      const cone = new THREE.LatheGeometry([[0.001, -0.62], [0.14, -0.5], [0.27, -0.22], [0.33, 0.1], [0.34, 0.3]].map(([a, z]) => new THREE.Vector2(a, z)), 32); cone.rotateX(Math.PI / 2); mesh(prop, cone, paint({ color: FLAG.blue }))
      const R = E.prop, bg = loft([[0.2, 0.18, 0.2], [0.55, 0.26, 0.12], [1, 0.34, 0.07], [R * 0.8, 0.33, 0.055], [R * 0.95, 0.24, 0.05], [R, 0.1, 0.05]].map(([r, c, t]) => ({ p: [r, 0.03 * r, -c / 2], c, t })), 8)
      for (let i = 0; i < 6; i++) mesh(prop, bg, M.dark).rotation.z = (i * Math.PI) / 3
    } else {
      const d = (E.fan ?? E.z + 0.7) - E.z, fan = new THREE.Group(); fan.position.z = Math.max(0.55, d + 0.12); pod.add(fan); spin.push(fan)
      mesh(fan, fanGeo, blade).castShadow = false
      const cg = new THREE.LatheGeometry([[0.001, -0.42], [0.1, -0.32], [0.19, -0.16], [0.26, 0.06]].map(([a, z]) => new THREE.Vector2(a * E.r, z * E.r)), 32); cg.rotateX(Math.PI / 2); mesh(fan, cg, new THREE.MeshStandardMaterial({ map: spinTex, roughness: 0.45, metalness: 0.3, ...DS }))
      const back = mesh(pod, new THREE.CircleGeometry(E.r * 0.84, 40), new THREE.MeshBasicMaterial({ color: '#0a0e10', ...DS })); back.position.z = fan.position.z + 0.32; back.castShadow = false
    }
  }
  const lamp = (parent, pos, color, size, kind) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.position.set(...pos); m.scale.setScalar(size); parent.add(m); lights.push({ m, kind, size }) }
  const [tx, ty, tz] = I.tip
  for (const s of [1, -1]) { lamp(wings, [s * (tx + 0.08), ty, tz], s > 0 ? '#17ff6a' : '#ff2415', 0.9, 'nav'); lamp(wings, [s * (tx + 0.08), ty, tz + 0.4], '#ffffff', 2.6, 'strobe'); if (!w.high) lamp(wings, [s * A.rx * 1.08, w.y + A.rx * w.dihedral, w.z + A.rx * w.sweep - 0.1], '#fff4dc', 1.1, 'land') }
  lamp(body, [0, I.tail, A.L + 0.1], '#ffffff', 0.7, 'nav'); lamp(body, [0, A.ry + 0.16, A.L * 0.42], '#ff1c10', 2, 'beacon'); lamp(body, [0, -A.ry * 1.2 - 0.14, A.L * 0.42], '#ff1c10', 2, 'beacon')
  return { root, body, wings, spin, lights, skin }
}
