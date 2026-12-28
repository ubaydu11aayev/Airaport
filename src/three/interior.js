import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { drawFlag } from './flag.js'
import { seatsOf } from '../../shared/aircraft.js'

const rb = (w, h, d, x, y, z, r = 0.03, rx = 0) => { const g = new RoundedBoxGeometry(w, h, d, r >= 0.04 ? 3 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); if (rx) g.rotateX(rx); g.translate(x, y, z); return g }
const flat = (g) => (g.index ? g.toNonIndexed() : g)
const merge = (l) => mergeGeometries(l.map(flat))
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

const BACK = { free: { economy: '#2b7d9b', business: '#8d5a40' }, taken: '#8b959a' }
export const SEAT_COLORS = { free: { economy: '#1d6a86', business: '#7a4a33' }, taken: '#59646a', held: '#d9a01c', selected: '#ff4a22', own: '#2f9e62' }

function wallTile(A) {
  const { pitch, a, b, y: wy } = A.win, y0 = A.floor, y1 = A.bin + 0.04, X = (y) => Math.sqrt(A.ri ** 2 - y * y)
  const per = [], n = 12, L = -pitch / 2, R = pitch / 2
  for (let i = 0; i < n; i++) per.push([L + (pitch * i) / n, y1]); for (let i = 0; i < n * 2; i++) per.push([R, y1 + ((y0 - y1) * i) / (n * 2)])
  for (let i = 0; i < n; i++) per.push([R - (pitch * i) / n, y0]); for (let i = 0; i < n * 2; i++) per.push([L, y0 + ((y1 - y0) * i) / (n * 2)])
  const hole = (ang, k) => { const c = Math.abs(Math.cos(ang) / (a * k)), s = Math.abs(Math.sin(ang) / (b * k)), r = Math.pow(c ** 3.4 + s ** 3.4, -1 / 3.4); return [Math.cos(ang) * r, wy + Math.sin(ang) * r] }
  const pos = [], uv = [], idx = [], rings = 11, P = per.length
  for (let k = 0; k < rings; k++) per.forEach(([z, y]) => {
    const ang = Math.atan2(y - wy, z); let q, d = 0
    if (k === 0) { q = hole(ang, 1); d = 0.11 } else if (k === 1) { q = hole(ang, 1.12); d = 0.035 } else if (k === 2) { q = hole(ang, 1.3); d = 0.004 } else { const h = hole(ang, 1.36), t = (k - 3) / (rings - 4); q = [h[0] + (z - h[0]) * t, h[1] + (y - h[1]) * t] }
    pos.push(X(q[1]) + d, q[1], q[0]); uv.push(q[0] / pitch + 0.5, (q[1] - y0) / (y1 - y0))
  })
  for (let k = 0; k < rings - 1; k++) for (let i = 0; i < P; i++) { const j = (i + 1) % P, p = k * P + i, r = k * P + j, s = p + P, t = r + P; idx.push(p, s, r, r, s, t) }
  let g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  if (g.attributes.normal.getX(P * 7) > 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals() }
  return g
}

function seatParts(w, biz) {
  const s = biz ? 1.12 : 1, W = w - 0.07
  const bh = 0.68 * s, tilt = biz ? 0.24 : 0.15
  const fabric = merge([rb(W, 0.13, 0.47 * s, 0, 0.42, 0, 0.05), rb(W * 0.96, bh, 0.1, 0, 0.5 + bh / 2, 0.27, 0.045, tilt), rb(W * 0.8, 0.19, 0.09, 0, 1.13 * (biz ? 1.05 : 1), 0.31 + (biz ? 0.07 : 0), 0.04, tilt)])
  const arm = (x) => [rb(biz ? 0.1 : 0.045, 0.045, 0.4, x, 0.63, 0.03, 0.02), rb(0.03, 0.2, 0.05, x, 0.53, 0.19, 0.01)]
  const shell = merge([rb(W, bh + 0.02, 0.045, 0, 0.52 + bh / 2, 0.345, 0.02, tilt), ...arm(-w / 2), ...arm(w / 2), ...(biz ? [rb(0.05, 1.05, 0.75, w / 2, 0.55, 0.2, 0.03)] : [])])
  const metal = merge([rb(0.035, 0.36, 0.035, -W * 0.38, 0.18, -0.13, 0.01), rb(0.035, 0.36, 0.035, W * 0.38, 0.18, -0.13, 0.01), rb(0.035, 0.36, 0.035, -W * 0.38, 0.18, 0.2, 0.01), rb(0.035, 0.36, 0.035, W * 0.38, 0.18, 0.2, 0.01), rb(W, 0.03, 0.035, 0, 0.34, -0.13, 0.01), rb(W, 0.03, 0.035, 0, 0.34, 0.2, 0.01)])
  const tray = merge([rb(W * 0.84, 0.27, 0.022, 0, 0.76, 0.375, 0.01, tilt), rb(W * 0.84, 0.17, 0.035, 0, 0.55, 0.36, 0.01, tilt)])
  const cover = rb(W * 0.7, 0.2, 0.012, 0, 1.13 * (biz ? 1.05 : 1), 0.257 + (biz ? 0.07 : 0), 0.005, tilt)
  const screen = new THREE.PlaneGeometry(W * 0.62, W * 0.35); screen.rotateX(tilt); screen.translate(0, biz ? 1.08 : 1.02, biz ? 0.46 : 0.413)
  return { fabric, shell, metal, tray, cover, screen }
}

function person() {
  const cap = (r, l, x, y, z, rx = 0, rz = 0) => { const g = new THREE.CapsuleGeometry(r, l, 3, 8); g.rotateX(rx); g.rotateZ(rz); g.translate(x, y, z); return g }
  const torso = new THREE.CapsuleGeometry(0.15, 0.3, 4, 12); torso.scale(1.18, 1, 0.78); torso.rotateX(0.13); torso.translate(0, 0.78, 0.13)
  const cloth = merge([torso, cap(0.047, 0.22, -0.2, 0.82, 0.1, 0.25), cap(0.047, 0.22, 0.2, 0.82, 0.1, 0.25), cap(0.04, 0.2, -0.18, 0.66, -0.03, 1.4, 0.0), cap(0.04, 0.2, 0.18, 0.66, -0.03, 1.4)])
  const legs = merge([cap(0.075, 0.34, -0.09, 0.545, -0.07, Math.PI / 2), cap(0.075, 0.34, 0.09, 0.545, -0.07, Math.PI / 2), cap(0.055, 0.34, -0.09, 0.27, -0.3), cap(0.055, 0.34, 0.09, 0.27, -0.3), rb(0.09, 0.07, 0.23, -0.09, 0.04, -0.35, 0.03), rb(0.09, 0.07, 0.23, 0.09, 0.04, -0.35, 0.03)])
  const head = new THREE.SphereGeometry(0.1, 14, 10); head.scale(0.86, 1.14, 0.98); head.translate(0, 1.2, 0.13)
  const ear = (x) => new THREE.SphereGeometry(0.022, 8, 6).scale(0.5, 1.3, 1).translate(x, 1.195, 0.14)
  const skin = merge([head, ear(-0.087), ear(0.087), new THREE.SphereGeometry(0.016, 8, 6).scale(0.8, 1.5, 1.2).translate(0, 1.19, 0.028), cap(0.047, 0.08, 0, 1.08, 0.15), new THREE.SphereGeometry(0.045, 10, 8).translate(-0.17, 0.665, -0.17), new THREE.SphereGeometry(0.045, 10, 8).translate(0.17, 0.665, -0.17)])
  const h = new THREE.SphereGeometry(0.108, 20, 14, 0, Math.PI * 2, 0, 1.75); h.rotateX(0.5); h.scale(0.92, 1.14, 1.02); h.translate(0, 1.212, 0.143)
  const long = new THREE.CapsuleGeometry(0.078, 0.15, 4, 12); long.scale(1.12, 1, 0.55); long.translate(0, 1.1, 0.215)
  return { cloth, legs, skin, hair: h, long }
}

export function buildInterior(A, type, route, kit) {
  const seats = seatsOf(type), root = new THREE.Group(), top = new THREE.Group(), body = new THREE.Group()
  root.add(top, body)
  const z0 = A.cabins[0].z - 1.15, z1 = seats.at(-1).z + 1.25, len = z1 - z0, mid = (z0 + z1) / 2
  const X = (y) => Math.sqrt(A.ri ** 2 - y * y), M4 = new THREE.Matrix4()
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.55, ...o })
  const inst = (geo, mat, list, parent = body) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m }
  const at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)

  // devor panellari va illyuminatorlar
  const wall = std({ roughness: 0.55, map: canvas(256, 512, (g, w, h) => { g.fillStyle = '#f1efea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c6be'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = 'rgba(60,55,45,.22)'; g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h); g.fillRect(0, h * 0.86, w, 2) }) })
  wall.shadowSide = THREE.DoubleSide
  const n = Math.floor(len / A.win.pitch), start = mid - ((n - 1) * A.win.pitch) / 2, tiles = []
  for (let i = 0; i < n; i++) tiles.push(at(0, 0, start + i * A.win.pitch), at(0, 0, start + i * A.win.pitch, Math.PI))
  inst(wallTile(A), wall, tiles)

  const shades = []
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { const q = Math.abs(Math.sin(i * 12.9 + s * 4.1) * 43758.5) % 1; if (q < 0.26) { const hh = A.win.b * (0.35 + q * 1.6), y = A.win.y + A.win.b * 1.12 - hh / 2; shades.push(new THREE.Matrix4().compose(new THREE.Vector3(s * (X(y) + 0.045), y, start + i * A.win.pitch), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)), new THREE.Vector3(1, hh, 1))) } }
  if (shades.length) inst(new THREE.BoxGeometry(0.012, 1, A.win.a * 2.45), std({ color: '#dddbd3', roughness: 0.6 }), shades)

  // pol
  const fx = X(A.floor), floorTex = canvas(512, 512, (g, w, h) => { g.fillStyle = '#2b3a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '150,180,190' : '0,10,15'},.10)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3) } })
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(fx * 2, len)
  if (kit) { kit.carpet.repeat.set(fx * 2, len) }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(fx * 2, len).rotateX(-Math.PI / 2), std(kit ? { map: kit.carpet, color: '#46616e', bumpMap: kit.carpet, bumpScale: 2, roughness: 0.97 } : { map: floorTex, roughness: 0.95 })); floor.position.set(0, A.floor, mid); floor.receiveShadow = true; body.add(floor)
  const eco = A.cabins.at(-1), aisles = [], total = eco.blocks.join('').length * eco.w + (eco.blocks.length - 1) * eco.aisle
  let ax = -total / 2; eco.blocks.slice(0, -1).forEach((b) => { ax += b.length * eco.w; aisles.push(ax + eco.aisle / 2); ax += eco.aisle })
  for (const x of aisles) for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.018, len - 0.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fd8ea' })); l.position.set(x + s * (eco.aisle / 2 - 0.03), A.floor + 0.004, mid); body.add(l) }

  const led = new THREE.MeshBasicMaterial({ color: '#dff4fb' })
  // yuk javonlari
  const plastic = std({ color: '#f3f2ee', roughness: 0.38 }), bx = X(A.bin), d = A.binD, H = A.ceil - A.bin
  const prof = new THREE.Shape(); prof.moveTo(bx + 0.02, A.bin); prof.lineTo(bx - d * 0.72, A.bin + 0.01); prof.quadraticCurveTo(bx - d, A.bin + 0.04, bx - d * 1.02, A.bin + H * 0.35); prof.quadraticCurveTo(bx - d, A.bin + H * 0.72, bx - d * 0.78, A.bin + H * 0.86); prof.lineTo(X(A.bin + H * 0.86) + 0.03, A.bin + H * 0.86); prof.closePath()
  const mod = 1.02, binG = new THREE.ExtrudeGeometry(prof, { depth: mod - 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 8 }); binG.translate(0, 0, -(mod - 0.05) / 2)
  const bins = [], nb = Math.floor((len - 0.1) / mod), bs = mid - ((nb - 1) * mod) / 2
  for (let i = 0; i < nb; i++) bins.push(at(0, 0, bs + i * mod), at(0, 0, bs + i * mod, Math.PI))
  inst(binG, plastic, bins, top)
  const latch = []; for (let i = 0; i < nb; i++) for (const s of [-1, 1]) latch.push(at(s * (bx - d * 1.03), A.bin + H * 0.17, bs + i * mod))
  inst(rb(0.02, 0.035, 0.14, 0, 0, 0, 0.008), std({ color: '#9aa3a7', metalness: 0.7, roughness: 0.35 }), latch, top)
  if (eco.blocks.length === 3) {
    const c = rb(Math.min(1.75, eco.blocks[1].length * eco.w * 0.9), 0.42, mod - 0.03, 0, A.bin + 0.45, 0, 0.13), l = []; for (let i = 0; i < nb; i++) l.push(at(0, 0, bs + i * mod)); inst(c, plastic, l, top)
  }
  // shift
  const cw = bx - d * 0.74, cg = new THREE.PlaneGeometry(cw * 2, len, 20, 1); cg.rotateX(Math.PI / 2)
  for (let i = 0, p = cg.attributes.position; i < p.count; i++) p.setY(i, A.ceil - 0.02 + 0.1 * (1 - (p.getX(i) / cw) ** 2)); cg.computeVertexNormals()
  const ceil = new THREE.Mesh(cg, std({ color: '#fbfaf7', roughness: 0.6, emissive: '#dcecf2', emissiveIntensity: 0.22 })); ceil.position.z = mid; ceil.material.shadowSide = THREE.DoubleSide; ceil.castShadow = true; top.add(ceil)
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, len - 0.2), led); l.position.set(s * (cw - 0.02), A.ceil - 0.05, mid); top.add(l) }
  // yo'lovchi ustidagi panel: chiroq, havo, belgi
  const psu = [], lamp = [], sign = [], rowsSeen = new Set()
  for (const s of seats) if (s.window) { const k = Math.sign(s.x), px = k * (bx - d * 0.45); psu.push(at(px, A.bin - 0.012, s.z - 0.1)); for (const o of [-0.09, 0, 0.09]) lamp.push(at(px + o, A.bin - 0.03, s.z - 0.02)); sign.push(at(px, A.bin - 0.03, s.z - 0.2)); rowsSeen.add(s.row) }
  inst(rb(d * 0.62, 0.03, 0.42, 0, 0, 0, 0.012), std({ color: '#d9dad7' }), psu, top)
  inst(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 14), new THREE.MeshBasicMaterial({ color: '#fff3d0' }), lamp, top)
  const signTex = canvas(256, 80, (g) => { g.fillStyle = '#15191b'; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#ffb35a'; g.fillStyle = '#ffb35a'; g.lineWidth = 6; g.beginPath(); g.arc(70, 40, 24, 0, 7); g.moveTo(53, 57); g.lineTo(87, 23); g.stroke(); g.fillRect(55, 37, 30, 6); g.strokeRect(150, 28, 26, 24); g.beginPath(); g.moveTo(130, 40); g.lineTo(150, 40); g.moveTo(176, 40); g.lineTo(204, 40); g.stroke() })
  inst(new THREE.PlaneGeometry(0.15, 0.045).rotateX(Math.PI / 2 + 0.0).rotateZ(0), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }), sign, top)

  // oldingi va orqa to'siqlar
  const bulk = canvas(512, 512, (g, w, h) => { g.fillStyle = '#ece8df'; g.fillRect(0, 0, w, h); drawFlag(g, aisles.length > 1 ? w / 2 - 44 : w * 0.17, h * 0.3, 88, 44); g.fillStyle = '#0b4d66'; g.fillRect(0, h * 0.72, w, h); g.fillStyle = '#d5d0c4'; const dw = w * 0.17; for (const x of aisles) { const c = w * (0.5 + x / (2 * A.ri)); g.fillStyle = '#c5c9c9'; g.fillRect(c - dw / 2, h * 0.16, dw, h * 0.6); g.strokeStyle = '#8b9293'; g.lineWidth = 3; g.strokeRect(c - dw / 2, h * 0.16, dw, h * 0.6) } })
  const bg = new THREE.CircleGeometry(A.ri + 0.02, 48)
  // old devorda kabinaga olib boradigan ochiq eshik
  const os = new THREE.Shape(); os.absarc(0, 0, A.ri + 0.02, 0, Math.PI * 2); const oh = new THREE.Path(); oh.moveTo(-0.42, A.floor + 0.01); oh.lineTo(0.42, A.floor + 0.01); oh.lineTo(0.42, A.floor + Math.min(1.98, A.ceil - A.floor - 0.08)); oh.lineTo(-0.42, A.floor + Math.min(1.98, A.ceil - A.floor - 0.08)); os.holes.push(oh)
  const fg = new THREE.ShapeGeometry(os, 40), fp = fg.attributes.position, fu = fg.attributes.uv; for (let i = 0; i < fp.count; i++) fu.setXY(i, fp.getX(i) / (2 * A.ri) + 0.5, fp.getY(i) / (2 * A.ri) + 0.5)
  const bm = std({ map: bulk })
  bm.side = THREE.DoubleSide
  for (const [z, r] of [[z0, 0], [z1, Math.PI]]) { const m = new THREE.Mesh(r ? bg : fg, bm); m.position.z = z; m.rotation.y = r; m.userData.bulk = true; top.add(m); for (const s of r ? [0] : [-1, 1]) { const lw = r ? fx * 1.9 : fx * 0.95 - 0.44, low = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.75, 0.05), std({ color: '#0b4d66' })); low.position.set(s * (0.44 + lw / 2), A.floor + 0.375, z); body.add(low) } }
  // sinflar orasidagi to'siq
  A.cabins.slice(1).forEach((c) => {
    const z = c.z - (c.blocks.length === 3 ? 0.85 : 0.62); let x = -(c.blocks.join('').length * c.w + (c.blocks.length - 1) * c.aisle) / 2
    c.blocks.forEach((b) => { const w = b.length * c.w; const p = new THREE.Mesh(rb(w * 0.96, 1.25, 0.05, 0, 0, 0, 0.03), std({ color: '#e4dfd3' })); p.position.set(x + w / 2, A.floor + 0.66, z); p.castShadow = p.receiveShadow = true; body.add(p); x += w + c.aisle })
  })

  // o'rindiqlar
  const map = canvas(512, 288, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0a3b50'); s.addColorStop(1, '#0f5f7c'); g.fillStyle = s; g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 36); g.lineTo(w, i * 36); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke() }
    g.strokeStyle = '#fff'; g.setLineDash([9, 8]); g.lineWidth = 4; g.beginPath(); g.moveTo(80, 200); g.quadraticCurveTo(256, 50, 432, 170); g.stroke(); g.setLineDash([])
    g.fillStyle = '#ff5a33'; for (const [x, y] of [[80, 200], [432, 170]]) { g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill() }
    g.fillStyle = '#fff'; g.font = '800 40px "Overpass Variable",Arial'; g.fillText(route?.[0] || 'TAS', 44, 254); g.textAlign = 'right'; g.fillText(route?.[1] || '', 470, 224)
  })
  const weave = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const q = 205 + ((x / 4 + y / 4) % 2) * 32 + Math.random() * 18; g.fillStyle = `rgb(${q},${q},${q})`; g.fillRect(x, y, 3.4, 3.4) }
    for (const x of [48, 208]) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x, 0, 2.5, h); g.fillStyle = 'rgba(255,255,255,.8)'; for (let y = 0; y < h; y += 12) g.fillRect(x + 5, y, 2, 7) }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(48, 118, 160, 2.5)
  })
  const cloth = canvas(256, 128, (g, w, h) => { g.fillStyle = '#f2f3f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(90,100,105,.06)'; g.fillRect(Math.random() * w, Math.random() * h, 9, 1) } drawFlag(g, w / 2 - 42, h / 2 - 21, 84, 42) })
  const mats = { fabric: std({ color: '#fff', roughness: 0.92, map: weave, bumpMap: weave, bumpScale: 1.4 }), shell: std({ color: '#fff', roughness: 0.45 }), metal: std({ color: '#aab2b6', metalness: 0.85, roughness: 0.35 }), tray: std({ color: '#8d989d', roughness: 0.5 }), cover: std({ map: cloth, roughness: 0.95 }), screen: new THREE.MeshBasicMaterial({ map }) }
  const pick = []
  if (kit) glbSeats()
  else for (const c of A.cabins) {
    const list = seats.filter((s) => s.cls === c.cls), m = list.map((s) => at(s.x, A.floor, s.z)), parts = seatParts(c.w, c.cls === 'business')
    for (const k in parts) { if (k === 'screen' && type === 'atr72') continue; const im = inst(parts[k], mats[k], m); if (k === 'screen') im.castShadow = false; if (k === 'fabric' || k === 'shell') { im.userData = { seats: list, back: k === 'shell' }; pick.push(im) } }
  }

  function glbSeats() {
    const flagCloth = canvas(512, 512, (g, w, h) => { g.fillStyle = '#f3f4f3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(80,95,100,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 8, 1) } drawFlag(g, 221, 44, 70, 35) })
    const cloth2 = std({ color: '#fff', roughness: 0.86, map: kit.cloth, bumpMap: kit.cloth, bumpScale: 2.2, side: THREE.DoubleSide }), D = { side: THREE.DoubleSide }
    const G = { fabric: cloth2, shell: std({ color: '#c9ced0', roughness: 0.42, ...D }), cover: std({ map: flagCloth, roughness: 0.95, ...D }), screen: std({ color: '#14191c', roughness: 0.25, ...D }), metal: std({ color: '#b3babd', metalness: 0.55, roughness: 0.38, ...D }), tray: std({ color: '#dfe1df', roughness: 0.45, ...D }) }
    for (const c of A.cabins) {
      const biz = c.cls === 'business', pre = biz ? 'biz-' : 'eco-', list = seats.filter((s) => s.cls === c.cls), sx = c.w / (biz ? 0.61 : 0.525)
      const m = list.map((s) => new THREE.Matrix4().makeScale(sx, 1, 1).setPosition(s.x, A.floor, s.z))
      for (const [n, geo] of Object.entries(kit.seat)) {
        if (!n.startsWith(pre)) continue
        const k = n.slice(4); if (type === 'atr72' && k === 'screen') continue
        const im = inst(geo, G[k], m); if (k === 'fabric' || k === 'shell' || k === 'metal') { im.userData = { seats: list, plain: k !== 'fabric' }; pick.push(im) }
      }
      if (type !== 'atr72') { const w = biz ? 0.36 : 0.205, p = new THREE.PlaneGeometry(w, w * 0.5625); p.rotateX(biz ? 0.14 : 0.1); p.translate(0, biz ? 0.93 : 1.2, biz ? 0.345 : 0.437); inst(p, mats.screen, m).castShadow = false }
    }
  }

  // band joylardagi yo'lovchilar
  const strand = canvas(128, 128, (g, w, h) => { g.fillStyle = '#bbb'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const q = (Math.random() * 190) | 0; g.fillStyle = `rgba(${q},${q},${q},.55)`; g.fillRect(Math.random() * w, 0, 1.2, h) } })
  const hairM = std({ roughness: 0.78, map: strand, bumpMap: strand, bumpScale: 2.5, envMapIntensity: 0.3 }), P = person(), idle = std({ roughness: 0.85 }), N = seats.length, zero = new THREE.Matrix4().makeScale(0, 0, 0)
  const crowd = (l) => l.map((p) => { p.map.anisotropy = 4; return inst(p.geo, std({ map: p.map, roughness: 0.82, side: THREE.DoubleSide }), seats.map(() => zero)) })
  const near = kit && crowd(kit.people), folk = kit && crowd(kit.low); let focus = null
  const ppl = folk ? {} : Object.fromEntries(Object.entries(P).map(([k, g]) => [k, inst(g, k === 'hair' || k === 'long' ? hairM : idle, seats.map(() => zero))]))
  const pal = { cloth: ['#31475a', '#a33b2f', '#e4dfd2', '#50705a', '#c08a3a', '#6b5b7b', '#22282c', '#8fa6b3', '#d8b7a0'], legs: ['#22303d', '#3a3a3c', '#57493d', '#2c4566'], skin: ['#e8bd9b', '#d9a47e', '#c48a63', '#f0cbb0', '#a8734f'], hair: ['#17120f', '#2e1f17', '#4a3222', '#77726d', '#120f0e'] }
  pal.long = pal.hair
  const col = new THREE.Color(), rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v) }
  if (folk) { let prev = -1; seats.forEach((s, i) => { let k = Math.floor(rnd(i + 1, 3) * folk.length); if (k === prev) k = (k + 1) % folk.length; prev = k; s.who ??= k; [...near, ...folk].forEach((f) => f.setColorAt(i, col.setHSL(rnd(i, 2), 0.16 * rnd(i, 4), 0.74 + 0.24 * rnd(i, 6)))) }) }
  else seats.forEach((_, i) => Object.keys(P).forEach((k, s) => ppl[k].setColorAt(i, col.set(pal[k][Math.floor(rnd(i + 1, (k === 'long' ? 3 : s) + 1) * pal[k].length)]))))

  const busy = []
  function setState(state, selected) {
    for (const im of pick) { if (im.userData.plain) continue; im.userData.seats.forEach((s, i) => { const v = s.id === selected ? 'selected' : state[s.id] === 'mine' ? 'selected' : state[s.id]; const C = im.userData.back ? { ...SEAT_COLORS, ...BACK } : SEAT_COLORS; im.setColorAt(i, col.set(v ? C[v] : C.free[s.cls])) }); im.instanceColor.needsUpdate = true }
    seats.forEach((s, i) => {
      const on = state[s.id] === 'taken' && s.id !== selected
      if (on) { const k = 0.93 + rnd(i, 9) * 0.12; M4.makeRotationY((rnd(i, 5) - 0.5) * 0.16).scale(new THREE.Vector3(k, k, k)).setPosition(s.x, A.floor + (1 - k) * 0.4, s.z + (s.cls === 'business' ? 0.04 : 0)) }
      busy[i] = on
      for (const k in ppl) ppl[k].setMatrixAt(i, on && (k !== 'long' || rnd(i, 7) > 0.55) ? M4 : zero)
    })
    if (folk) place(); for (const k in ppl) ppl[k].instanceMatrix.needsUpdate = true
  }
  // Kameraga yaqin yo'lovchilar to'liq, qolganlari yengil modelda; bo'sh nusxalar umuman chizilmaydi
  function place() {
    const f = focus || { x: 0, z: -99 }, R = 2.7, c = seats.length, nN = near.map(() => 0), nF = folk.map(() => 0)
    seats.forEach((s, i) => {
      if (!busy[i]) return
      const k = s.who % folk.length, close = Math.hypot(s.x - f.x, s.z - f.z) < R, m = (close ? near : folk)[k], j = (close ? nN : nF)[k]++
      m.setMatrixAt(j, M4.makeTranslation(s.x, A.floor, s.z - (s.cls === 'business' ? 0.02 : 0))); m.setColorAt(j, col.setHSL(rnd(i, 2), 0.16 * rnd(i, 4), 0.74 + 0.24 * rnd(i, 6)))
    })
    near.forEach((m, k) => { m.count = nN[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }); folk.forEach((m, k) => { m.count = nF[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true })
  }
  const setFocus = (s) => { if (focus === s) return; focus = s; if (folk) place() }
  const setTime = (t) => { led.color.set(t === 'night' ? '#5f86ff' : t === 'dusk' ? '#ffb98a' : '#e4f5fb'); ceil.material.emissive.set(t === 'night' ? '#3b56b8' : t === 'dusk' ? '#ffb48a' : '#dcecf2'); ceil.material.emissiveIntensity = t === 'night' ? 0.35 : 0.22 }
  // yurish uchun bo'sh joy: yo'laklar va qatorsiz zonalar, o'rindiqlardan o'tib bo'lmaydi
  const free = (x, z, deck) => {
    if (z < z0 + 0.12) return !!deck && z > deck.z0 + 1.75 * deck.k && Math.abs(x) < (z < deck.z1 - 0.1 ? 0.3 : 0.27)
    if (z > z1 - 0.3 || Math.abs(x) > X(A.floor + 1.5) - 0.42) return false
    for (const s of seats) if (Math.abs(z - s.z - 0.03) < 0.5 && Math.abs(x - s.x) < s.w / 2 + 0.07) return false
    return true
  }
  const aisleAt = (x) => aisles.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))
  return { root, top, body, free, aisles, aisleAt, pick, setState, setFocus, setTime, seats, z0, z1, N }
}
