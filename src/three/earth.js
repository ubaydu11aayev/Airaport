import * as THREE from 'three'
import { CITIES } from '../../shared/cities.js'
import { AIRPORTS } from '../../shared/airports.js'

// Haqiqiy Yer: Sentinel-2 suratlari (EOX), AWS Terrain Tiles relyefi, NASA tungi chiroqlari
const IMG = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`
const DEM = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`
const LIT = (z, x, y) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/${z}/${y}/${x}.jpg`
export const EARTH_CREDIT = 'Yer: Sentinel-2 cloudless 2016, EOX (Copernicus), CC BY 4.0. Relyef: AWS Terrain Tiles. Tungi chiroqlar: NASA'
const C = 40075016.7, RAD = Math.PI / 180, RANGE = 420000, ROOT = 5

const mercY = (lat) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / (2 * Math.PI)
// Katta aylana bo'ylab yo'l: t = 0..1
export function greatCircle(a, b) {
  const A = AIRPORTS[a], B = AIRPORTS[b], v = (p) => { const f = p.lat * RAD, l = p.lon * RAD; return [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)] }
  const p = v(A), q = v(B), w = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])), s = Math.sin(w)
  const at = (t) => { const m = Math.sin((1 - t) * w) / s, n = Math.sin(t * w) / s, r = p.map((c, i) => c * m + q[i] * n); return { lat: Math.atan2(r[2], Math.hypot(r[0], r[1])) / RAD, lon: Math.atan2(r[1], r[0]) / RAD } }
  return { length: w * 6371000, at(t) { const o = at(t), n = at(t + 1e-4), dl = (n.lon - o.lon) * RAD; o.heading = Math.atan2(Math.sin(dl) * Math.cos(n.lat * RAD), Math.cos(o.lat * RAD) * Math.sin(n.lat * RAD) - Math.sin(o.lat * RAD) * Math.cos(n.lat * RAD) * Math.cos(dl)); return o } }
}

// Shahar ustida aylana
function orbit(code) {
  const [lat, lon, , R] = CITIES[code], ky = 1 / 111320, kx = ky / Math.cos(lat * RAD)
  return { length: 2 * Math.PI * R, at(t) { const a = t * 2 * Math.PI; return { lat: lat + Math.cos(a) * R * ky, lon: lon + Math.sin(a) * R * kx, heading: a + Math.PI / 2 } } }
}

function gridGeometry(n) { // 0..1 to'r, chetida pastga tushgan "etak" (qo'shni bo'laklar orasidagi yoriqni yopadi)
  const pos = [], idx = [], M = n + 3
  for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const sk = i < 0 || j < 0 || i > n || j > n; pos.push(Math.min(n, Math.max(0, i)) / n, sk ? 1 : 0, Math.min(n, Math.max(0, j)) / n) }
  for (let j = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.push(a, c, b, b, c, d) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0, 0.5), 1.1); return g
}

const VERT = `varying vec2 u;varying vec3 w;varying vec3 nn;uniform sampler2D dem;uniform vec3 du;uniform float size,alt,hasDem;uniform vec2 org,hd;
  float px(vec2 p){vec4 c=texture2D(dem,(p+.5)/256.);return max((c.r*256.+c.g+c.b/256.)*255.-32768.,-30.);}
  float H(vec2 q){vec2 p=clamp((q*du.z+du.xy)*256.-.5,0.,255.),i=floor(p),f=p-i;vec2 a=min(i+1.,255.);return mix(mix(px(i),px(vec2(a.x,i.y)),f.x),mix(px(vec2(i.x,a.y)),px(a),f.x),f.y);}
  void main(){u=position.xz;float h=0.;nn=vec3(0.,1.,0.);if(hasDem>.5){h=H(u);float e=1./32.;float hx=H(u+vec2(e,0.))-H(u-vec2(e,0.)),hz=H(u+vec2(0.,e))-H(u-vec2(0.,e));nn=normalize(vec3(-hx,2.*e*size,-hz));}
    vec2 xz=org+u*size;float d2=dot(xz,xz);w=vec3(xz.x,h-alt-d2/12742000.-position.y*size*.06,xz.y);gl_Position=projectionMatrix*viewMatrix*vec4(w.x*hd.x+w.z*hd.y,w.y,w.z*hd.x-w.x*hd.y,1.);}`
const FRAG = `precision highp float;varying vec2 u;varying vec3 w;varying vec3 nn;uniform sampler2D img,cmap,lmap,ov;uniform float hasO;uniform vec3 lu,sunL,haze,light,amb,co;uniform vec2 o1,oc;uniform float night,hasL,shadowH,cover,alt;
  void main(){vec3 a=texture2D(img,u).rgb;float g=dot(a,vec3(.3,.55,.15));a=max(mix(vec3(g),a,1.03)*1.5-.004,0.);a=a*1.12/(1.+a*1.05);
    vec4 q=hasO>.5?texture2D(ov,u):vec4(0.);if(hasO>.5)a=mix(mix(a,vec3(dot(a,vec3(.33)))*vec3(1.04,1.,.94),.25),pow(q.rgb/max(q.a,.001),vec3(2.2))*1.15,q.a);
    float n=max(dot(normalize(nn),sunL),0.)/max(sunL.y,.12);n=clamp(n,0.,1.9);
    vec2 s=w.xz+sunL.xz/max(sunL.y,.18)*min(shadowH-w.y,9000.);float c=texture2D(cmap,s/co.x+o1).r+(texture2D(cmap,s/co.x*.31+oc).b-.5)*1.5;float sh=1.-.62*smoothstep(co.y,co.y+.16,c)*(1.-night);
    vec3 k=a*(amb+light*n*sh);
    if(hasL>.5){float l=dot(texture2D(lmap,u*lu.z+lu.xy).rgb,vec3(.4,.4,.2));l=pow(smoothstep(.10,1.,l),1.5);float cs=clamp(alt/110.,9.,90.);float t=fract(sin(dot(floor(w.xz/cs+o1*3000.),vec2(12.99,78.23)))*43758.5);k+=night*l*(alt<2000.?(hasO>.5?.05:.22):1.)*vec3(1.,.66,.30)*(.25+smoothstep(.6,1.,t)*2.8+g*1.5);}
    if(hasO>.5&&night>.5){float rd=smoothstep(.8,.97,q.a)*step(max(abs(q.r-q.g),abs(q.g-q.b))/max(q.a,.01),.05);k+=rd*vec3(1.,.62,.28)*(.16+.75*pow(fract(sin(dot(floor(w.xz/28.),vec2(41.3,289.1)))*4375.5),9.));}
    float d=length(w);float f=1.-exp(-pow(d/105000.,1.25));k=mix(k,haze,f*.97);gl_FragColor=vec4(k,1.);
    #include <colorspace_fragment>
  }`

const BV = `attribute vec4 b;attribute vec3 nr;varying vec2 u;varying vec3 w,n;varying vec2 s;uniform sampler2D dem;uniform vec3 du;uniform float size,alt,hasDem,grow;uniform vec2 org,hd;
  float px(vec2 p){vec4 c=texture2D(dem,(p+.5)/256.);return max((c.r*256.+c.g+c.b/256.)*255.-32768.,-30.);}
  float H(vec2 q){vec2 p=clamp((q*du.z+du.xy)*256.-.5,0.,255.),i=floor(p),f=p-i;vec2 a=min(i+1.,255.);return mix(mix(px(i),px(vec2(a.x,i.y)),f.x),mix(px(vec2(i.x,a.y)),px(a),f.x),f.y);}
  void main(){u=uv;s=vec2(b.z,b.w);n=nr;float h=hasDem>.5?H(b.xy):0.;vec2 xz=org+position.xz*size;w=vec3(xz.x,h-alt+position.y*grow-dot(xz,xz)/12742000.,xz.y);gl_Position=projectionMatrix*viewMatrix*vec4(w.x*hd.x+w.z*hd.y,w.y,w.z*hd.x-w.x*hd.y,1.);}`
const BF = `precision highp float;varying vec2 u;varying vec3 w,n;varying vec2 s;uniform vec3 sunL,haze,light,amb;uniform float night,dusk;
  float r1(float x){return fract(sin(x*127.1)*43758.5);}float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+s.x*917.)*43758.5);}
  void main(){vec3 N=normalize(n);float k=s.x,tall=smoothstep(34.,70.,s.y);vec3 V=normalize(-w);
    vec3 wall=k<.3?vec3(.66,.60,.50):k<.5?vec3(.74,.72,.68):k<.66?vec3(.58,.50,.42):k<.8?vec3(.50,.34,.26):k<.92?vec3(.80,.78,.74):vec3(.46,.48,.50);wall=pow(wall,vec3(2.2))*(.85+.3*r1(k*7.));
    vec3 c;float em=0.;
    if(N.y>.5){c=k<.4?vec3(.20,.20,.20):k<.62?vec3(.27,.12,.085):k<.8?vec3(.33,.32,.30):vec3(.12,.19,.25);float g=r2(floor(u/vec2(3.5)));c*=.86+.22*g;if(s.y>14.)c=mix(c,vec3(.42),step(.95,g));}
    else{vec2 q=vec2(u.x/3.1,u.y/3.15),f=fract(q),id=floor(q);vec2 e=fwidth(q);float fade=1.-smoothstep(.25,.75,max(e.x,e.y));
      vec2 lo=mix(vec2(.24,.26),vec2(.05,.10),tall),hi=mix(vec2(.76,.80),vec2(.95,.93),tall);vec2 a=smoothstep(lo-e,lo+e,f)*(1.-smoothstep(hi-e,hi+e,f));float win=a.x*a.y*step(0.,u.y);float avg=(hi.x-lo.x)*(hi.y-lo.y);
      float m=mix(avg,win,fade);vec3 R=reflect(-V,N);vec3 glass=mix(vec3(.02,.035,.05),haze*.8,.18+.5*pow(1.-max(dot(V,N),0.),3.))*(.75+.5*r2(id));
      c=mix(wall*(1.-.12*step(.94,f.y)*fade),glass,m);if(u.y<4.&&k>.45&&s.y>8.)c=mix(c,vec3(.10,.11,.12),.55*fade);
      float on=step(1.-.42*max(night,dusk*.6),r2(id+3.7));em=mix(avg*.36*max(night,dusk*.5),win*on,fade);
      c*=.62+.38*smoothstep(0.,14.,u.y);c+=pow(max(dot(R,sunL),0.),60.)*light*m*.9*(1.-night);}
    float l=max(dot(N,sunL),0.)/max(sunL.y,.35);vec3 o=c*(amb*1.35*(.75+.25*N.y)+light*min(l,1.6));o+=em*mix(vec3(1.,.72,.38),vec3(.85,.92,1.),step(.8,r2(floor(u/9.))))*(night>.5?.9:.55);
    float d=length(w);o=mix(o,haze,(1.-exp(-pow(d/105000.,1.25)))*.97);gl_FragColor=vec4(o,1.);
    #include <colorspace_fragment>
  }`

export class Earth {
  constructor(renderer, sky, low, onChange) {
    Object.assign(this, { r: renderer, sky, low, onChange, cache: new Map(), queue: [], active: 0, night: false, stamp: 0, ok: false, fails: 0, dead: false })
    this.maxZ = low ? 12 : 13; this.f = low ? 1.5 : 2.1; this.max = low ? 260 : 420; this.geo = gridGeometry(32); this.world = new THREE.Group(); this.meshes = []; this.tiles = new Map(); this.city = null; this.agl = 8600
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true; this.blank = blank
    this.U = { hd: { value: new THREE.Vector2(1, 0) }, alt: { value: 10000 }, cmap: { value: sky.map }, sunL: sky.C.sunL, haze: sky.U.haze, light: { value: new THREE.Vector3(1, 1, 1) }, amb: { value: new THREE.Vector3(0.3, 0.35, 0.4) }, o1: sky.C.o1, oc: sky.C.oc, co: sky.C.co, night: { value: 0 }, shadowH: { value: -6500 }, cover: sky.C.cover, dusk: { value: 0 } }
    this.lift = sky.C.sunL
    this.setRoute('TAS', 'FEG', 0.1)
  }
  setRoute(a, b, t = 0.08) { if (!AIRPORTS[a] || !AIRPORTS[b] || a === b) { a = 'TAS'; b = 'FEG' } this.from = a; this.to = b; this.path = greatCircle(a, b); this.t = t; this.place() }
  setTime(name) {
    this.night = name === 'night'; this.U.night.value = this.night ? 1 : 0; this.U.dusk.value = name === 'dusk' ? 1 : 0
    const [l, a] = { day: [[1.0, 0.95, 0.86], [0.24, 0.30, 0.40]], dusk: [[1.05, 0.52, 0.25], [0.20, 0.15, 0.24]], night: [[0.02, 0.028, 0.05], [0.010, 0.014, 0.028]] }[name] || [[1, 1, 1], [0.3, 0.3, 0.3]]
    this.U.light.value.set(...l); this.U.amb.value.set(...a); this.select()
  }
  // Past uchish: tanlangan shahar ustida, yerdan ~560 m balandda. code = null bo'lsa odatdagi marshrut
  setCity(code) {
    if (!CITIES[code]) code = null
    if (this.city === code) return
    if (code && !this.city) this.back = this.t
    this.city = code; this.maxZ = code ? 14 : this.low ? 12 : 13; this.dropTiles()
    if (code) { this.path = orbit(code); this.t = 0.55; this.agl = 560; this.U.alt.value = CITIES[code][2] + 560 } else { this.path = greatCircle(this.from, this.to); this.t = this.back ?? 0.1; this.U.alt.value = this.cruise; this.agl = this.cruise - 1200 }
    this.place(); this.select()
  }
  setCruise(alt) { this.cruise = alt; if (!this.city) { this.U.alt.value = alt; this.agl = alt - 1200 } }

  // ---- binolar ----
  worker() {
    if (this.wk) return this.wk
    this.wk = new Worker(new URL('./city.worker.js', import.meta.url), { type: 'module' }); this.busy = 0
    this.wk.onmessage = ({ data: d }) => {
      this.busy--; const T = this.tiles.get(d.id); if (!T || this.dead) { d.img?.close(); return this.askTiles() }
      if (d.error) { T.state = 3; T.at = performance.now(); return this.askTiles() }
      const t = new THREE.Texture(d.img); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; T.tex = t; T.state = 2; T.n = d.n
      if (d.pos.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('nr', new THREE.BufferAttribute(d.nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('b', new THREE.BufferAttribute(d.b, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0, 0.5), 0.9)
        const m = (T.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BV, fragmentShader: BF, uniforms: { ...this.U, dem: { value: this.blank }, du: { value: new THREE.Vector3(0, 0, 1) }, hasDem: { value: 0 }, size: { value: 1 }, org: { value: new THREE.Vector2() }, grow: { value: 0.02 } } })))
        m.userData = { z: 14, x: T.x, y: T.y }; m.renderOrder = -29; m.visible = false; this.world.add(m); this.put(m)
      }
      this.need = true; this.askTiles()
    }
    return this.wk
  }
  askTiles() {
    if (!this.city || this.dead) return
    const n = 2 ** 14, cx = this.mx * n, cy = this.my * n, R = this.low ? 3 : 4, wk = this.worker(), want = []
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < R) want.push([d, x, y]) }
    want.sort((a, b) => a[0] - b[0])
    for (const [d, x, y] of want) {
      const id = x + '/' + y, T = this.tiles.get(id); if (T && (T.state !== 3 || performance.now() - T.at < 15000)) continue
      if (this.busy >= 2) break
      const s = this.sky.C.sunL.value, l = Math.hypot(s.x, s.z) || 1
      this.tiles.set(id, { x, y, state: 1 }); this.busy++; wk.postMessage({ id, z: 14, x, y, m: this.k / n, sun: [s.x / l, s.z / l, Math.min(2.4, l / Math.max(0.2, s.y))], px: d > 1.6 ? 512 : this.low ? 1024 : 2048, min: d > 2 ? 110 : 25 })
    }
    for (const [id, T] of this.tiles) if (T.state > 1 && Math.hypot(T.x + 0.5 - cx, T.y + 0.5 - cy) > R + 1.5) { this.drop(T); this.tiles.delete(id) }
  }
  drop(T) { T.tex?.dispose(); T.tex?.image?.close?.(); if (T.mesh) { this.world.remove(T.mesh); T.mesh.geometry.dispose(); T.mesh.material.dispose() } }
  dropTiles() { for (const T of this.tiles.values()) this.drop(T); this.tiles.clear() }

  place() {
    const p = (this.pos = this.path.at(this.t)); this.world.rotation.y = p.heading; this.U.hd.value.set(Math.cos(p.heading), Math.sin(p.heading))
    this.mx = p.lon / 360 + 0.5; this.my = mercY(p.lat); this.k = C * Math.cos(p.lat * RAD)
    this.sky.moveClouds(this.mx * this.k, this.my * this.k, p.heading)
    for (const m of this.meshes) this.put(m)
    for (const T of this.tiles.values()) if (T.mesh) this.put(T.mesh)
  }
  put(m) { const s = 1 / 2 ** m.userData.z, U = m.material.uniforms, x = (m.userData.x * s - this.mx) * this.k, z = (m.userData.y * s - this.my) * this.k; U.org.value.set(x, z); U.size.value = s * this.k; m.position.set(x, -this.U.alt.value, z); m.scale.setScalar(s * this.k) }

  // ---- yuklash navbati ----
  get(kind, z, x, y) {
    const n = 2 ** z; x = ((x % n) + n) % n; if (y < 0 || y >= n) return null
    const id = kind + z + '/' + x + '/' + y; let e = this.cache.get(id)
    if (!e) { e = { id, kind, z, x, y, tex: null, state: 0, tries: 0 }; this.cache.set(id, e); this.queue.push(e) }
    e.stamp = this.stamp; return e
  }
  pump() {
    this.queue = this.queue.filter((e) => { if (e.stamp === this.stamp) return true; this.cache.delete(e.id); return false }).sort((a, b) => a.z - b.z)
    while (this.active < (this.low ? 8 : 12) && this.queue.length) this.fetch(this.queue.shift())
  }
  async fetch(e) {
    this.active++; e.state = 1
    try {
      const r = await fetch((e.kind === 'i' ? IMG : e.kind === 'd' ? DEM : LIT)(e.z, e.x, e.y), { signal: AbortSignal.timeout(20000), referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(r.status)
      const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (this.dead) return b.close()
      const t = new THREE.Texture(b); t.flipY = false; t.needsUpdate = true
      if (e.kind === 'd') { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false } else { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 }
      t.onUpdate = () => { b.close(); t.onUpdate = null }
      e.tex = t; e.state = 2; this.fails = 0
    } catch { e.state = 3; this.fails++; if (++e.tries < 3) setTimeout(() => { if (!this.dead && this.cache.has(e.id)) { e.state = 0; this.queue.push(e); this.pump() } }, 4000 * e.tries) }
    this.active--; if (this.dead) return
    this.need = true; this.pump()
  }

  // ---- ko'rinadigan bo'laklarni tanlash ----
  dist(z, x, y) { const s = 1 / 2 ** z, dx = Math.max(x * s - this.mx, 0, this.mx - (x + 1) * s), dy = Math.max(y * s - this.my, 0, this.my - (y + 1) * s); return Math.hypot(dx, dy) * this.k }
  dem(z, x, y) { const q = Math.min(z, 2); for (let k = q; k <= Math.min(z, 6); k++) { const e = this.get('d', z - k, x >> k, y >> k); if (e?.state === 2) return [e.tex, ((x >> 0) - ((x >> k) << k)) / 2 ** k, (y - ((y >> k) << k)) / 2 ** k, 1 / 2 ** k, e.id]; if (k === q && !e) return null } return null }
  select() {
    if (!this.path) return
    this.stamp++; const out = [], self = this, alt = Math.max(300, this.agl)
    const ready = (z, x, y) => self.get('i', z, x, y)?.state === 2
    const walk = (z, x, y) => {
      const d = self.dist(z, x, y); if (d > RANGE) return true
      const size = self.k / 2 ** z, me = ready(z, x, y)
      if (z < self.maxZ && Math.hypot(d, alt) < size * self.f) {
        const kids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [z + 1, x * 2 + a, y * 2 + b])
        if (kids.map((k) => self.dist(...k) > RANGE || ready(...k)).every(Boolean) || !me) { const n = out.length; const all = kids.map((k) => walk(...k)).every(Boolean); if (all) return true; if (!me) return false; out.length = n }
        else kids.forEach((k) => self.get('i', ...k))
      }
      if (me) out.push([z, x, y]); return me
    }
    const n = 2 ** ROOT, rx = Math.floor(this.mx * n), ry = Math.floor(this.my * n)
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) walk(ROOT, rx + i, ry + j)
    const keep = new Map(this.meshes.map((m) => [m.name, m])), next = []
    for (const [z, x, y] of out) {
      const name = z + '/' + x + '/' + y; let m = keep.get(name)
      if (m) keep.delete(name)
      else {
        m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...this.U, img: { value: this.get('i', z, x, y).tex }, dem: { value: this.blank }, du: { value: new THREE.Vector3(0, 0, 1) }, hasDem: { value: 0 }, lmap: { value: this.blank }, lu: { value: new THREE.Vector3(0, 0, 1) }, hasL: { value: 0 }, ov: { value: this.blank }, hasO: { value: 0 }, size: { value: 1 }, org: { value: new THREE.Vector2() } } }))
        m.name = name; m.userData = { z, x, y }; m.renderOrder = -30; this.world.add(m); this.put(m)
      }
      const U = m.material.uniforms, d = this.dem(z, x, y); if (d) { U.dem.value = d[0]; U.du.value.set(d[1], d[2], d[3]); U.hasDem.value = 1 }
      if (this.night) { const k = Math.max(0, z - 8), e = this.get('l', z - k, x >> k, y >> k); if (e?.state === 2) { U.lmap.value = e.tex; U.lu.value.set((x - ((x >> k) << k)) / 2 ** k, (y - ((y >> k) << k)) / 2 ** k, 1 / 2 ** k); U.hasL.value = 1 } }
      if (z === 14) { const T = this.tiles.get(x + '/' + y), on = T?.state === 2; U.hasO.value = on ? 1 : 0; U.ov.value = on ? T.tex : this.blank }
      next.push(m)
    }
    for (const m of keep.values()) { this.world.remove(m); m.material.dispose() }
    this.meshes = next; this.ok = next.length > 0
    for (const T of this.tiles.values()) if (T.mesh) { const d = this.dem(14, T.x, T.y), U = T.mesh.material.uniforms; if (d) { U.dem.value = d[0]; U.du.value.set(d[1], d[2], d[3]); U.hasDem.value = 1; T.mesh.visible = true } }
    this.askTiles(); this.pump()
    if (this.cache.size > this.max) for (const e of [...this.cache.values()].filter((e) => e.stamp < this.stamp - 3 && e.state !== 1).sort((a, b) => a.stamp - b.stamp).slice(0, this.cache.size - this.max)) { e.tex?.dispose(); this.cache.delete(e.id) }
    this.onChange()
  }

  // speed: m/s; mult: namoyish uchun tezlashtirish; track: uchib ketgan reysning haqiqiy vaqti
  update(dt, now, moving) {
    if (moving) {
      if (this.city) { this.t = (this.t + (dt * 78) / this.path.length) % 1 }
      else if (this.track) this.t = Math.min(0.995, Math.max(0.005, (Date.now() - this.track.dep) / (this.track.arr - this.track.dep)))
      else { this.t += (dt * this.speed * this.mult) / this.path.length; if (this.t > 0.93) this.t = 0.05 }
      this.place()
    }
    for (const T of this.tiles.values()) if (T.mesh?.visible) { const g = T.mesh.material.uniforms.grow; if (g.value < 1) { g.value = Math.min(1, g.value + (moving ? dt * 1.1 : 1)); this.onChange() } }
    const c = this.sky.C.cover, goal = this.ok ? 0 : 1; if (Math.abs(c.value - goal) > 0.004) { c.value += (goal - c.value) * Math.min(1, moving ? dt * 1.6 : 1); this.onChange() }
    if (this.need ? now - (this.at || 0) > 180 : now - (this.at || 0) > 700 && moving) { this.at = now; this.need = false; this.select() }
  }
  info() {
    const p = this.pos, near = Object.entries(AIRPORTS).map(([c, a]) => [c, Math.hypot((a.lat - p.lat) * 111, (a.lon - p.lon) * 111 * Math.cos(p.lat * RAD))]).sort((a, b) => a[1] - b[1])[0]
    return { lat: p.lat, lon: p.lon, alt: this.U.alt.value, left: Math.round(((1 - this.t) * this.path.length) / 1000), to: this.to, near: near[0], nearKm: Math.round(near[1]), real: !!this.track && !this.city, ok: this.ok, city: this.city, agl: 560, homes: this.city ? [...this.tiles.values()].reduce((a, T) => a + (T.n || 0), 0) : 0 }
  }
  dispose() { this.dead = true; this.wk?.terminate(); this.dropTiles(); for (const e of this.cache.values()) e.tex?.dispose(); for (const m of this.meshes) m.material.dispose(); this.geo.dispose(); this.blank.dispose() }
}
