import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { AIRCRAFT } from '../../shared/aircraft.js'
import { buildExterior } from './exterior.js'
import { buildDeck, Stewardess } from './crew.js'
import { buildInterior } from './interior.js'
export { loadModel, loadKit, loadCrew } from './models.js'
import { Earth } from './earth.js'
import { buildSky, TIMES } from './sky.js'

const LOW = (navigator.deviceMemory || 8) < 8
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const V = (x, y, z) => new THREE.Vector3(x, y, z)
export { EARTH_CREDIT } from './earth.js'
const free = (root) => root.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const k of ['map', 'roughnessMap', 'emissiveMap', 'bumpMap']) m[k]?.dispose(); m.dispose() } if (o.isInstancedMesh) o.dispose() })

// Butun sayt uchun bitta WebGL oynasi: sahifadan sahifaga o'tganda qayta ochilmaydi va xotira sarflamaydi
let shared = null
function renderer() {
  if (shared && !shared.getContext().isContextLost()) return shared
  shared?.dispose(); shared = null
  let err
  for (const o of [{ antialias: true }, { antialias: false, powerPreference: 'low-power' }, { antialias: false, precision: 'mediump', stencil: false }]) {
    try { return (shared = new THREE.WebGLRenderer(o)) } catch (e) { err = e }
  }
  throw Object.assign(new Error('WebGL ochilmadi: ' + err?.message), { kind: 'gl' })
}

export class AircraftScene {
  constructor(el, { type, route, reg, model, time = 'day', hero = false, track, onPick, onHover, onGeo, onTalk, onLost }) {
    Object.assign(this, { el, hero, track, onPick, onHover, onGeo, onTalk, mode: 'ext', state: {}, selected: null, time })
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const r = (this.r = renderer())
    this.lost = (e) => { e.preventDefault(); shared = null; onLost?.() }; r.domElement.addEventListener('webglcontextlost', this.lost)
    r.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 1.75)); r.toneMapping = THREE.ACESFilmicToneMapping
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false
    el.append(r.domElement)
    const s = (this.s = new THREE.Scene()); r.autoClear = false; r.info.autoReset = true
    this.sky = buildSky(r, LOW); const ws = (this.ws = new THREE.Scene()); this.wc = new THREE.PerspectiveCamera()
    this.earth = new Earth(r, this.sky, LOW, () => { this.dirty = true }); this.earth.world.add(this.sky.clouds); ws.add(this.sky.group, this.earth.world)
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.3, 9000)
    const sun = (this.sun = new THREE.DirectionalLight('#fff', 3)); sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 2048 : 4096, LOW ? 1024 : 2048)
    this.hemi = new THREE.HemisphereLight('#ffffff', '#b9c4c8', 0.5); s.add(sun, sun.target, this.hemi)
    const c = (this.ctl = new OrbitControls(this.cam, r.domElement)); c.enableDamping = true; c.enablePan = false; c.enabled = !hero; c.addEventListener('change', () => { this.dirty = true })
    this.yaw = 0; this.pitch = 0
    this.kitReady = false; this.keys = {}; this.move = { x: 0, y: 0 }; this.load(type, route, reg, model, true)
    this.events()
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(el); this.size()
    this.setTime(time); this.go('ext', true)
    this.last = performance.now(); r.setAnimationLoop((t) => this.frame(t))
  }

  // Samolyotni almashtirish: bitta WebGL oynasi qayta ishlatiladi
  load(type, route, reg, model, first) {
    const t0 = performance.now()
    if (this.stew) { this.stew.root.removeFromParent(); this.stew = null }
    if (this.plane) { free(this.plane); this.s.remove(this.plane) }
    const E = this.earth, [ra, rb] = route || [], alt = type === 'atr72' ? 5400 : 9800
    E.setCruise(alt); this.cruise = alt; E.U.shadowH.value = this.sky.setAlt(alt, !!E.city); E.speed = AIRCRAFT[type].speed / 3.6; E.track = this.track; E.mult = this.track ? 1 : 5
    if (E.from !== ra || E.to !== rb) E.setRoute(ra, rb, 0.1)
    this.type = type; this.A = AIRCRAFT[type]; this.state = {}; this.selected = null
    this.plane = new THREE.Group(); this.plane.position.z = -this.A.L / 2; this.s.add(this.plane)
    this.ext = buildExterior(this.A, reg, model, type); this.plane.add(this.ext.root); this.int = null
    if (!this.hero && this.kitReady) this.fit(type, route)
    this.route = route
    performance.measure('samolyot', { start: t0, end: performance.now() })
    if (!first) { this.sum = this.cnt = 0; this.setTime(this.time); this.go(this.kitReady ? this.mode : 'ext', true) }
  }

  // Salon va ekipaj: samolyot ko'ringandan keyin keladi
  addCabin(kit, crew) {
    if (this.kitReady) return
    this.kit = kit; this.crew = crew; this.kitReady = true; this.fit(this.type, this.route); this.int.setTime(this.time); this.int.setState(this.state, this.selected); this.show('ext')
  }
  fit(type, route) {
    this.int = buildInterior(this.A, type, route, this.kit); this.int.root.visible = false; this.plane.add(this.int.root); this.pin(); this.int.setState({}, null); this.deck = null
    if (this.crew) {
      this.deck = buildDeck(this.A, this.crew, this.int.z0); this.deck.group.visible = false; this.int.root.add(this.deck.group)
      this.stew = new Stewardess(this.crew.stewardess, this.A, this.int.aisles[0], this.int.z0 + 0.7, this.int.z1 - 0.7); this.int.root.add(this.stew.root); this.stew.place()
    }
  }

  setCity(code) { const E = this.earth; E.setCity(code); E.U.shadowH.value = this.sky.setAlt(this.cruise, !!E.city); this.dirty = true }

  setTime(name) {
    this.time = name; const T = (this.T = TIMES[name] || TIMES.day)
    this.s.environment = this.sky.set(T); this.r.toneMappingExposure = T.exp; this.sun.color.set(T.light); this.earth.place(); this.earth.setTime(name)
    this.ext.skin.emissiveIntensity = T.win; this.int?.setTime(name)
    for (const l of this.ext.lights) l.m.material.opacity = l.kind === 'nav' ? Math.min(1, T.lamp + 0.3) : l.kind === 'land' ? T.lamp * 0.8 : 0
    this.show(this.shown || 'ext')
  }

  pin() {
    const g = (this.marker = new THREE.Group()), m = new THREE.MeshBasicMaterial({ color: '#ff4a22', depthTest: false, transparent: true })
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), m), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8), m)
    this.stem = stem; this.ball = ball; g.add(ball, stem); g.traverse((o) => (o.renderOrder = 10)); g.visible = false; this.plane.add(g)
  }

  views() {
    const { A } = this, sel = this.sel(), wide = this.cam.aspect > 1.15, k = wide ? 1 : 1.55
    const q = THREE.MathUtils.clamp(1.25 / this.cam.aspect, 1, 2.3)
    if (this.mode === 'ext') return { pos: V(-A.L * 0.76 * q, A.L * 0.15 * q, -A.L * 0.84 * q), tgt: V(0, 0.4, 0), fov: 38 }
    const z = (sel ? sel.z : (this.int.z0 + this.int.z1) / 2) - A.L / 2, len = this.int.z1 - this.int.z0
    if (this.mode === 'cabin') return sel ? { pos: V(sel.x * 0.4, 6.4 * k, z + 4.4 * k), tgt: V(sel.x * 0.4, A.floor + 0.5, z - 0.5), fov: 42 }
      : { pos: V(-A.ri * 1.6, len * 0.62 * k, z + len * 0.6 * k), tgt: V(0, A.floor, z + len * 0.04), fov: 42 }
    if (this.mode === 'pilot') { const e = this.deck?.eye || V(0, A.floor + 1.4, this.int.z0); return { pos: V(e.x, e.y, e.z - A.L / 2), fov: wide ? 74 : 86 } }
    if (this.mode === 'walk') { const s = sel || this.int.seats.find((q) => q.aisle && q.cls === 'economy'); const w = (this.walk = { x: this.int.aisleAt(s.x), z: s.z, bob: 0 }); return { pos: V(w.x, A.floor + 1.62, w.z - A.L / 2), fov: wide ? 74 : 86 } }
    const s = sel || this.int.seats.find((x) => x.window && x.x < 0 && x.z > A.wing.z + A.wing.root * (A.wing.high ? -0.6 : 1.2))
    return { pos: V(s.x * 0.93, A.floor + 1.2, s.z - A.L / 2 + 0.04), fov: wide ? 72 : 84, seat: s }
  }
  sel() { return this.selected && this.int?.seats.find((s) => s.id === this.selected) }

  go(mode, now) {
    const FP = ['seat', 'walk', 'pilot']; this.fp = FP.includes(mode)
    if (mode !== this.mode && FP.includes(this.mode) && !this.fp) this.show(mode)
    const from = this.mode; this.mode = mode
    const v = this.views()
    this.int?.setFocus(mode === 'seat' ? v.seat : mode === 'walk' ? { ...this.walk } : mode === 'cabin' ? this.sel() || null : null)
    if (mode === 'walk' || mode === 'pilot') { this.yaw = 0; this.pitch = mode === 'pilot' ? -0.12 : -0.08; v.tgt = v.pos.clone().add(this.look()) }
    if (mode === 'seat') { this.yaw = v.seat.window ? Math.sign(-v.seat.x) * 0.72 : Math.sign(-v.seat.x || 1) * 0.28; this.pitch = -0.1; v.tgt = v.pos.clone().add(this.look()) }
    if (this.fp && FP.includes(from)) this.show(mode); else if (!this.fp || from === 'ext') this.show(this.fp ? 'cabin' : mode)
    const el = this.ctl; el.enabled = false
    el.minDistance = mode === 'ext' ? this.A.L * 0.3 : 1.5; el.maxDistance = mode === 'ext' ? this.A.L * 2.4 : this.A.L * 1.1; el.maxPolarAngle = mode === 'ext' ? 2.0 : 1.35
    // darhol o'tishda kamera shu zahoti joyiga qo'yiladi, aks holda keyingi harakat (0,0,0) dan boshlanadi
    if (now) { this.cam.position.copy(v.pos); this.ctl.target.copy(v.tgt); this.cam.fov = v.fov; this.cam.updateProjectionMatrix() }
    this.dirty = true; this.tw = { t: now || this.calm ? 1 : 0, p0: this.cam.position.clone(), g0: this.ctl.target.clone(), f0: this.cam.fov, ...v }
  }
  look() { return V(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)) }

  show(mode) {
    const { ext, int, A, sun, T } = this, inside = mode !== 'ext', seat = inside && mode !== 'cabin', n = this.time === 'night', dusk = this.time === 'dusk'
    ext.body.visible = !inside; ext.wings.visible = !(mode === 'cabin' && A.wing.high)
    if (int) { int.root.visible = inside; int.top.visible = seat; if (this.deck) this.deck.group.visible = mode === 'walk' || mode === 'pilot' }
    this.cam.near = seat ? 0.06 : 0.3; this.cam.updateProjectionMatrix()
    const c = sun.shadow.camera, span = inside ? A.L * 0.5 : A.L * 0.64, h = inside ? 3.6 : A.L * 0.46
    sun.target.position.set(0, 0, 0)
    sun.position.copy(mode === 'cabin' ? V(-0.4, 1, 0.12).normalize() : seat ? V(-0.85, dusk ? 0.24 : 0.5, -0.12).normalize() : T.sun).multiplyScalar(100)
    Object.assign(c, { left: -span, right: span, top: h, bottom: -h, near: 10, far: 200 }); c.updateProjectionMatrix()
    sun.shadow.normalBias = inside ? 0.025 : 0.07; sun.shadow.bias = inside ? -0.0004 : -0.0008; sun.shadow.radius = 2.2
    sun.intensity = T.power * (seat ? 1.25 : mode === 'cabin' ? 0.75 : 1)
    this.hemi.color.set(inside ? (n ? '#b9c8ff' : dusk ? '#ffe2c8' : '#ffffff') : n ? '#8ea6e0' : '#ffffff'); this.hemi.groundColor.set(inside ? (n ? '#5b5f7c' : '#c9c4ba') : T === TIMES.day ? '#b9c4c8' : '#5a5564')
    this.hemi.intensity = seat ? (n ? 0.62 : dusk ? 1.35 : 2.1) : mode === 'cabin' ? (n ? 0.9 : dusk ? 0.9 : 1.05) : T.hemi
    this.s.environmentIntensity = seat ? 0.6 : mode === 'cabin' ? 0.7 : T.env
    this.r.shadowMap.needsUpdate = true; this.shown = mode; this.dirty = true; this.mark()
  }

  setSeats(state, selected) {
    this.state = state; this.selected = selected; if (!this.int) return
    this.int.setState(state, selected); this.r.shadowMap.needsUpdate = true; this.dirty = true; this.mark()
  }
  mark() {
    const s = this.sel(), m = this.marker; if (!m) return
    m.visible = !!s && (this.shown === 'ext' || this.shown === 'cabin'); if (!s) return
    const ext = this.shown === 'ext', h = ext ? this.A.ry + 2.6 : 1.1, base = ext ? 0 : this.A.floor + 1.25
    m.position.set(s.x, base, s.z); this.ball.position.y = h; this.ball.scale.setScalar(ext ? (this.A.L / 38) * 1.7 : 0.6); this.stem.scale.y = h; this.stem.position.y = h / 2; this.stem.scale.x = this.stem.scale.z = ext ? 2 : 0.8
  }

  events() {
    const d = this.r.domElement, ray = new THREE.Raycaster(), p = new THREE.Vector2(); let down = null, ox = 0, oy = 0
    d.style.touchAction = this.hero ? 'auto' : 'none'
    const hit = (e) => { if (!this.int || this.mode !== 'cabin') return null; const b = d.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(p, this.cam); const h = ray.intersectObjects(this.int.pick)[0]; return h && h.object.userData.seats[h.instanceId] }
    this.on = {
      pointerdown: (e) => { down = [e.clientX, e.clientY]; ox = e.clientX; oy = e.clientY; if (this.fp) d.setPointerCapture(e.pointerId) },
      pointermove: (e) => {
        if (this.fp && down && !this.tw) { this.yaw += (e.clientX - ox) * 0.0042; this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - oy) * 0.0036, -1.1, 0.9); ox = e.clientX; oy = e.clientY; this.dirty = true; return }
        if (down || e.pointerType === 'touch') return
        const s = hit(e); d.style.cursor = s ? 'pointer' : 'grab'; const b = d.getBoundingClientRect(); this.onHover?.(s ? { seat: s, x: e.clientX - b.left, y: e.clientY - b.top } : null)
      },
      pointerup: (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const s = hit(e); if (s) this.onPick?.(s) } down = null },
      pointercancel: () => { down = null }, pointerleave: () => { this.onHover?.(null) },
    }
    if (!this.hero) for (const k in this.on) d.addEventListener(k, this.on[k])
    const K = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run' }
    this.key = (e) => { const k = K[e.code]; if (!k || (e.type === 'keydown' && (this.mode !== 'walk' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)))) return; this.keys[k] = e.type === 'keydown'; if (this.mode === 'walk') e.preventDefault() }
    this.blur = () => { this.keys = {} }
    if (!this.hero) { addEventListener('keydown', this.key); addEventListener('keyup', this.key); addEventListener('blur', this.blur) }
  }
  // Salonda erkin yurish
  stroll(dt) {
    const w = this.walk, k = this.keys, f = (k.f ? 1 : 0) - (k.b ? 1 : 0) + this.move.y, s = (k.r ? 1 : 0) - (k.l ? 1 : 0) + this.move.x, n = Math.hypot(f, s)
    if (n > 0.05) {
      const v = (dt * (k.run ? 2.6 : 1.45)) / Math.max(1, n), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), dx = (-sn * f + cs * s) * v, dz = (-cs * f - sn * s) * v, st = this.stew
      const ok = (x, z) => this.int.free(x, z, this.deck) && !(st && Math.hypot(x - st.x, z - st.z) < 0.5 && Math.hypot(x - st.x, z - st.z) < Math.hypot(w.x - st.x, w.z - st.z))
      if (ok(w.x + dx, w.z)) w.x += dx; if (ok(w.x, w.z + dz)) w.z += dz
      else { const a = this.int.aisleAt(w.x), c = w.z < this.int.z0 + 0.3 ? 0 : a, t = Math.sign(c - w.x) * Math.min(Math.abs(c - w.x), Math.abs(dz) * 0.8); if (ok(w.x + t, w.z)) w.x += t } // yo'lakka silliq burilish
      w.bob += v * 4.6; this.dirty = true
    }
    const z = w.z - this.A.L / 2; this.cam.position.set(w.x, this.A.floor + 1.62 + Math.sin(w.bob * 2) * 0.014, z)
    if (!w.f || Math.hypot(w.f.x - w.x, w.f.z - w.z) > 0.8) { w.f = { x: w.x, z: w.z }; this.int.setFocus(w.f) }
    const st = this.stew, near = st && Math.hypot(st.x - w.x, st.z - w.z) < 1.5, dk = this.deck && w.z < this.deck.z1 + 0.2, now = performance.now()
    if (near && !w.met) { w.met = true; w.i = ((w.i ?? -1) + 1) % 4; this.say('Styuardessa', ['Assalomu alaykum! Xush kelibsiz. Choy yoki suv keltiraymi?', 'O‘rindig‘ingiz qulaymi? Yordam kerak bo‘lsa, aytarsiz.', 'Oldinda uchuvchilar kabinasi bor, bemalol qarab chiqishingiz mumkin.', 'Yaxshi parvoz tilayman!'][w.i]) } else if (!near && st && Math.hypot(st.x - w.x, st.z - w.z) > 3) w.met = false
    if (dk && !w.deck) { w.deck = true; this.greet() } else if (!dk && w.z > this.int.z0 + 1) w.deck = false
    if (this.talkEnd && now > this.talkEnd) { this.talkEnd = 0; this.onTalk?.(null) }
  }
  say(who, text) { this.talkEnd = performance.now() + 5500; this.onTalk?.({ who, text }) }
  greet() { const g = this.earth.info(); this.say('Kapitan', g.city ? 'Kabinaga xush kelibsiz! Hozir yerdan 560 metr balandda, shahar ustida uchyapmiz.' : `Kabinaga xush kelibsiz! Balandligimiz ${g.alt} metr, manzilgacha ${g.left} kilometr qoldi.`) }

  size() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; this.r.setSize(w, h); this.cam.aspect = w / h
    if (this.hero && w > 900) this.cam.setViewOffset(w, h, w * 0.15, 0, w, h); else this.cam.clearViewOffset()
    this.cam.updateProjectionMatrix(); this.dirty = true
  }

  frame(t) {
    const gap = t - this.last, dt = Math.min(0.05, gap / 1000); this.last = t
    this.adapt(gap)
    if (!this.calm) {
      for (const f of this.ext.spin) f.rotation.z += dt * 17
      if (this.shown === 'ext') { this.plane.rotation.z = Math.sin(t / 2600) * 0.014 - (this.earth.city ? 0.16 : 0); this.plane.rotation.x = Math.sin(t / 3700) * 0.006; this.plane.position.y = Math.sin(t / 1900) * 0.2 } else { this.plane.rotation.set(0, 0, 0); this.plane.position.y = 0 }
      // aviatsiyadagidek: qo'shaloq oq chaqnash va qizil mayoq
      const a = t % 1300, st = a < 55 || (a > 140 && a < 195) ? 1 : 0, be = Math.max(0, 1 - Math.abs((t % 1100) - 700) / 110)
      for (const l of this.ext.lights) if (l.kind === 'strobe') l.m.material.opacity = st * this.T.lamp; else if (l.kind === 'beacon') l.m.material.opacity = be * this.T.lamp
    }
    this.earth.update(dt, t, !this.calm)
    if (this.onGeo && t - (this.geoAt || 0) > 500) { this.geoAt = t; this.onGeo(this.earth.info()) }
    const { tw, cam, ctl } = this
    if (this.hero) {
      const a = 0.72 + (this.calm ? 0 : Math.sin(t / 9000) * 0.22), k = cam.aspect > 1.1 ? 1.32 : 1.85, L = this.A.L
      cam.position.set(-Math.sin(a) * L * 1.02 * k, L * 0.12, -Math.cos(a) * L * 1.02 * k); cam.lookAt(0, L * 0.02, 0)
    } else if (tw) {
      tw.t = Math.min(1, tw.t + Math.min(0.3, gap / 1000) / 1.25); const e = ease(tw.t)
      cam.position.lerpVectors(tw.p0, tw.pos, e); ctl.target.lerpVectors(tw.g0, tw.tgt, e); cam.fov = THREE.MathUtils.lerp(tw.f0, tw.fov, e); cam.updateProjectionMatrix(); cam.lookAt(ctl.target)
      if (this.fp && this.shown !== this.mode && tw.t > 0.8) this.show(this.mode)
      if (tw.t === 1) { if (this.fp) this.show(this.mode); this.tw = null; ctl.enabled = !this.fp; if (this.mode === 'pilot') this.greet() }
    } else if (this.fp) { if (this.mode === 'walk') this.stroll(dt); else if (this.talkEnd && t > this.talkEnd) { this.talkEnd = 0; this.onTalk?.(null) } cam.lookAt(cam.position.clone().add(this.look())) }
    else ctl.update()
    if (this.stew && this.shown !== 'ext' && !this.calm) this.stew.update(dt, this.mode === 'walk' && !tw ? this.walk : null)
    if (this.calm && !tw && !this.dirty) return
    this.dirty = false; const wc = this.wc; cam.updateMatrixWorld(); wc.copy(cam); wc.near = this.earth.city ? 8 : 40; wc.far = 600000; wc.updateProjectionMatrix()
    this.r.clear(); this.r.render(this.ws, wc); this.r.clearDepth(); this.r.render(this.s, cam)
  }

  // Sekin qurilmada tasvir va yer aniqligini bosqichma-bosqich pasaytiradi, harakat to'xtamaydi
  adapt(gap) {
    if (this.calm || document.hidden || gap > 500 || this.earth.active || this.level >= 3) return
    this.sum = (this.sum || 0) + gap; this.cnt = (this.cnt || 0) + 1
    if (this.cnt < 24) return
    const avg = this.sum / this.cnt; this.sum = this.cnt = 0
    if (avg < 40) return
    this.level = (this.level || 0) + 1; this.r.setPixelRatio(Math.max(0.65, this.r.getPixelRatio() * 0.8)); this.earth.f = Math.max(1.2, this.earth.f * 0.85)
    this.size()
  }

  dispose() {
    this.r.setAnimationLoop(null); this.ro.disconnect(); this.stew?.root.removeFromParent(); removeEventListener('keydown', this.key); removeEventListener('keyup', this.key); removeEventListener('blur', this.blur); this.ctl.dispose()
    for (const k in this.on) this.r.domElement.removeEventListener(k, this.on[k])
    free(this.s); this.earth.dispose(); free(this.ws); this.sky.dispose(); this.r.renderLists.dispose(); this.r.domElement.removeEventListener('webglcontextlost', this.lost); this.r.domElement.style.cursor = ''; this.r.domElement.remove(); if (this.r !== shared) this.r.dispose()
  }
}
