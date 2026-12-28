import * as THREE from 'three'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

// Uchuvchilar kabinasi va unga olib boradigan yo'lak
export function buildDeck(A, kit, zCabin) {
  const g = new THREE.Group(), k = THREE.MathUtils.clamp(A.rx / 1.975, 0.8, 1.18), z0 = 0.6 * Math.min(A.rx, 2.75), z1 = z0 + 2.81 * k, std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.62, envMapIntensity: 0.55, side: THREE.DoubleSide, ...o })
  const deck = new THREE.Group(); deck.position.set(0, A.floor, z0); deck.scale.set(k, 1, k); g.add(deck)
  for (const p of kit.deck) { const m = new THREE.Mesh(p.geo, std({ map: p.map, color: p.map ? '#ffffff' : p.color, roughness: 0.7 })); m.castShadow = m.receiveShadow = true; deck.add(m) }
  // ekranlar: parvoz ko'rsatkichlari
  const pfd = (nd) => canvas(256, 256, (c) => {
    c.fillStyle = '#05080a'; c.fillRect(0, 0, 256, 256)
    if (nd) { c.strokeStyle = '#e8eef0'; c.lineWidth = 2; for (const r of [60, 110]) { c.beginPath(); c.arc(128, 200, r, Math.PI * 1.08, Math.PI * 1.92); c.stroke() } c.strokeStyle = '#35d07a'; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 200); c.lineTo(134, 120); c.lineTo(158, 50); c.stroke(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(128, 186); c.lineTo(116, 208); c.lineTo(140, 208); c.fill(); c.fillStyle = '#35d07a'; c.font = '700 18px Arial'; c.fillText('GS 448', 12, 28); c.fillStyle = '#4fc3f7'; c.fillText('FEG', 166, 54) }
    else { c.fillStyle = '#2f86d6'; c.fillRect(58, 44, 140, 84); c.fillStyle = '#7a4a22'; c.fillRect(58, 128, 140, 84); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(58, 128); c.lineTo(198, 128); for (const d of [-40, -20, 20, 40]) { c.moveTo(108, 128 + d); c.lineTo(148, 128 + d) } c.stroke(); c.strokeStyle = '#ffd24a'; c.lineWidth = 5; c.beginPath(); c.moveTo(78, 128); c.lineTo(108, 128); c.moveTo(148, 128); c.lineTo(178, 128); c.stroke(); c.fillStyle = '#39434a'; c.fillRect(10, 44, 38, 168); c.fillRect(208, 44, 40, 168); c.fillStyle = '#fff'; c.font = '700 17px Arial'; for (let i = 0; i < 5; i++) { c.fillText(290 - i * 10, 13, 66 + i * 34); c.fillText(330 - i * 5, 212, 66 + i * 34) } c.fillStyle = '#35d07a'; c.fillText('SPEED   ALT   NAV', 52, 28) }
  })
  const A1 = pfd(false), B1 = pfd(true), scr = new THREE.PlaneGeometry(0.185, 0.185)
  for (const [x, t] of [[-0.7, A1], [-0.49, B1], [0.49, B1], [0.7, A1]]) { const m = new THREE.Mesh(scr, new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, 0.76, 0.56); m.rotation.x = -0.22; deck.add(m) }
  // uchuvchilar
  kit.pilots.forEach((p, i) => { const m = new THREE.Mesh(p.geo, std({ map: p.map, roughness: 0.8 })); m.position.set((i ? 1 : -1) * 0.56 * k, A.floor - 0.02, z0 + 1.52 * k); m.castShadow = m.receiveShadow = true; g.add(m) })
  // yo'lak: devor, shift, pol, hojatxona va oshxona eshiklari
  const len = zCabin - z1, w = 0.5, H = Math.min(2.05, A.ceil - A.floor - 0.06)
  if (len > 0.1) {
    const wall = canvas(512, 512, (c) => { c.fillStyle = '#ebe7de'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#0b4d66'; c.fillRect(0, 430, 512, 82); c.fillStyle = '#d9d5ca'; c.fillRect(130, 60, 250, 420); c.strokeStyle = '#8f9696'; c.lineWidth = 5; c.strokeRect(130, 60, 250, 420); c.fillStyle = '#9aa2a4'; c.fillRect(346, 262, 14, 46); c.fillStyle = '#2b8a4b'; c.fillRect(338, 240, 30, 12); c.fillStyle = '#31424b'; c.font = '700 30px Arial'; c.fillText('WC', 232, 130) })
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, H), std({ map: wall })); m.rotation.y = -s * Math.PI / 2; m.position.set(s * w, A.floor + H / 2, z1 + len / 2); m.receiveShadow = true; g.add(m) }
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, len).rotateX(Math.PI / 2), std({ color: '#f4f2ec', emissive: '#dfe9ec', emissiveIntensity: 0.35 })); c.position.set(0, A.floor + H, z1 + len / 2); g.add(c)
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, len).rotateX(-Math.PI / 2), std({ color: '#3b4a52', roughness: 0.95 })); f.position.set(0, A.floor + 0.003, z1 + len / 2); g.add(f)
  }
  // kabina orqa devori, eshik ochiq
  const R = Math.max(0.6, A.rx * 0.94), sh = new THREE.Shape(); sh.moveTo(-R, 0); sh.lineTo(R, 0); sh.lineTo(R, 1.35); sh.quadraticCurveTo(R * 0.8, 2.12, 0, 2.2); sh.quadraticCurveTo(-R * 0.8, 2.12, -R, 1.35); const ho = new THREE.Path(); ho.moveTo(-0.38, 0.01); ho.lineTo(0.38, 0.01); ho.lineTo(0.38, 1.92); ho.lineTo(-0.38, 1.92); sh.holes.push(ho)
  const back = new THREE.Mesh(new THREE.ShapeGeometry(sh), std({ color: '#6f8088' })); back.position.set(0, A.floor, z1); g.add(back)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.9, 0.04), std({ color: '#d8d5cc' })); door.position.set(-0.465, A.floor + 0.95, z1 + 0.41); door.rotation.y = Math.PI / 2; g.add(door)
  return { group: g, z0, z1, k, eye: V(0, A.floor + 1.52, z0 + 2.5 * k), dispose() {} }
}

// Skeletli styuardessa: yo'lakda yuradi, to'xtab yo'lovchilarga xizmat qiladi, oldingizda turib qoladi
export class Stewardess {
  constructor(src, A, lane, zMin, zMax) {
    this.A = A; this.x = lane; this.z = zMin + (zMax - zMin) * 0.55; this.zMin = zMin; this.zMax = zMax; this.dir = 1; this.phase = 0; this.wait = 0; this.w = 1; this.face = 0; this.next = 2.4
    const o = (this.o = src); o.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = true; for (const x of [].concat(m.material)) { x.roughness = 0.8; x.metalness = 0 } } })
    this.root = new THREE.Group(); this.root.add(o); this.b = {}
    o.traverse((x) => { if (x.isBone) (this.b[x.name] ||= x) })
    if (!this.done) { o.scale.setScalar(0.01 * (o.userData.s || 1)) }
    this.root.updateMatrixWorld(true)
    const wp = (x) => x.getWorldPosition(V()), aim = (n, c, d) => { const x = this.b[n], y = this.b[c]; if (!x || !y) return; const P = x.parent.getWorldQuaternion(new THREE.Quaternion()), Q = new THREE.Quaternion().setFromUnitVectors(wp(y).sub(wp(x)).normalize(), d.normalize()); x.quaternion.premultiply(P.clone().invert().multiply(Q).multiply(P)); this.root.updateMatrixWorld(true) }
    for (const [S, g] of [['L', 1], ['R', -1]]) { aim(`Bip01_${S}_UpperArm`, `Bip01_${S}_Forearm`, V(g * 0.12, -1, 0.02)); aim(`Bip01_${S}_Forearm`, `Bip01_${S}_Hand`, V(g * 0.02, -1, 0.22)) }
    this.rest = {}
    for (const n of ['Thigh', 'Calf', 'Foot', 'UpperArm', 'Forearm'].flatMap((n) => ['L', 'R'].map((s) => `Bip01_${s}_${n}`)).concat('Bip01_Spine1', 'Bip01_Head')) { const x = this.b[n]; if (!x) continue; const inv = x.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); this.rest[n] = { x, q: x.quaternion.clone(), X: V(1, 0, 0).applyQuaternion(inv).normalize(), Y: V(0, 1, 0).applyQuaternion(inv).normalize() } }
    this.pose(0, 0)
  }
  turn(n, a, y = 0) { const r = this.rest[n]; if (!r) return; r.x.quaternion.setFromAxisAngle(r.X, a); if (y) r.x.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(r.Y, y)); r.x.quaternion.multiply(r.q) }
  pose(w, serve) {
    const p = this.phase
    for (const [S, o] of [['L', 0], ['R', Math.PI]]) {
      const s = Math.sin(p + o); this.turn(`Bip01_${S}_Thigh`, -s * 0.42 * w); this.turn(`Bip01_${S}_Calf`, Math.max(0, Math.sin(p + o - 1.9)) * 0.85 * w + 0.06 * w); this.turn(`Bip01_${S}_Foot`, -s * 0.12 * w)
      this.turn(`Bip01_${S}_UpperArm`, s * 0.3 * w - serve * (S === 'R' ? 0.75 : 0.35)); this.turn(`Bip01_${S}_Forearm`, -0.12 - 0.18 * w - serve * (S === 'R' ? 0.95 : 1.1))
    }
    this.turn('Bip01_Spine1', 0.02 + serve * 0.16, Math.sin(p) * 0.05 * w); this.turn('Bip01_Head', serve * 0.14, serve * Math.sin(p * 0.6 + this.z) * 0.1)
  }
  update(dt, player) {
    let block = false
    if (player) { const dz = player.z - this.z, d = Math.hypot(player.x - this.x, dz); block = d < 1.7; if (block) this.want = Math.atan2(player.x - this.x, dz) }
    let go = 0
    if (!block) {
      if (this.wait > 0) { this.wait -= dt; this.want = this.side * Math.PI / 2 + (this.dir > 0 ? 0 : 0) }
      else {
        go = 1; this.z += this.dir * 0.72 * dt; this.next -= 0.72 * dt; this.want = this.dir > 0 ? 0 : Math.PI
        if (this.z > this.zMax || this.z < this.zMin) { this.dir *= -1; this.z = THREE.MathUtils.clamp(this.z, this.zMin, this.zMax) } else if (this.next < 0) { this.wait = 2.6 + Math.random() * 2; this.side = Math.random() < 0.5 ? 1 : -1; this.next = 1.6 + Math.random() * 5 }
      }
    }
    const d = Math.atan2(Math.sin(this.want - this.face), Math.cos(this.want - this.face)); this.face += d * Math.min(1, dt * 5)
    this.w += (go - this.w) * Math.min(1, dt * 7); this.s = (this.s || 0) + ((this.wait > 0 && !block ? 1 : block ? 0.25 : 0) - (this.s || 0)) * Math.min(1, dt * 4); this.phase += dt * (go ? 5.6 : 1.5)
    this.pose(this.w, this.s); this.place()
  }
  place() { this.root.position.set(this.x, this.A.floor + Math.abs(Math.cos(this.phase)) * 0.018 * this.w, this.z); this.root.rotation.y = this.face }
}
