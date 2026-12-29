import { BufferAttribute, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bytes } from './bytes.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
// Siqilgan (butun sonli) atributlarni oddiy metrlarga qaytaradi: kod geometriyani tugun matritsasisiz ishlatadi
function plain(root) {
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return
    const g = o.geometry
    for (const [k, a] of Object.entries(g.attributes)) { const n = a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) f[i * n + c] = a.getComponent(i, c); g.setAttribute(k, new BufferAttribute(f, n)) }
    g.applyMatrix4(o.matrixWorld)
  })
  root.traverse((o) => { if (!o.isBone && !o.isSkinnedMesh) { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1) } })
  return root
}

const cache = new Map()
// GLB yuklanmasa null qaytadi va kod bilan chizilgan zaxira model ko'rsatiladi
export function loadModel(type) {
  if (!cache.has(type)) cache.set(type, bytes(type).then((b) => loader().parseAsync(b, '')).then((g) => plain(g.scene)).catch((e) => { console.warn('GLB yuklanmadi:', type, e.message); cache.delete(type); return null }))
  return cache.get(type)
}

// Salon to'plami: o'rindiqlar (FlightGear), o'tirgan odamlar (Microsoft Rocketbox), mato va gilam
let kit
export function loadKit() {
  const g = loader(), t = new TextureLoader(), tex = (u) => t.loadAsync('/models/' + u).then((x) => { x.colorSpace = SRGBColorSpace; x.wrapS = x.wrapT = RepeatWrapping; x.anisotropy = 8; return x })
  return (kit ||= Promise.all([g.loadAsync('/models/cabin.glb'), g.loadAsync('/models/people.glb'), tex('seat.jpg'), tex('carpet.jpg')]).then(([c, p, cloth, carpet]) => {
    const seat = {}, people = [], low = []
    plain(c.scene); plain(p.scene)
    c.scene.traverse((o) => { if (o.isMesh) seat[o.name] = o.geometry })
    p.scene.traverse((o) => { if (o.isMesh) (o.name.startsWith('low-') ? low : people).push({ geo: o.geometry, map: o.material.map }) })
    return { seat, people, low, cloth, carpet }
  }).catch((e) => { console.warn('Salon modellari yuklanmadi:', e.message); kit = null; return null }))
}

// Ekipaj va uchuvchilar kabinasi
let crew
export function loadCrew() {
  const g = loader(), list = (u) => g.loadAsync(u).then((r) => { const l = []; plain(r.scene).traverse((o) => { if (o.isMesh && !o.name.startsWith('low-')) l.push({ geo: o.geometry, map: o.material.map, color: o.material.color }) }); return l })
  return (crew ||= Promise.all([list('/models/deck.glb'), list('/models/pilots.glb'), g.loadAsync('/models/stewardess.glb')]).then(([deck, pilots, s]) => ({ deck, pilots, stewardess: s.scene })).catch((e) => { console.warn('Ekipaj modellari yuklanmadi:', e.message); crew = null; return null }))
}
