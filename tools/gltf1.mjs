// glTF 1.0 (GLB v1) faylni o'qiydi va barcha qismlarni dunyo koordinatasida qaytaradi
import { readFileSync } from 'node:fs'
import { Matrix4, Matrix3, Vector3, Quaternion } from 'three'

export function readGLB1(file) {
  const b = readFileSync(file), cl = b.readUInt32LE(12), total = b.readUInt32LE(8)
  if (b.toString('latin1', 0, 4) !== 'glTF' || b.readUInt32LE(4) !== 1) throw new Error(file + ': GLB v1 emas')
  if (total !== b.length) throw new Error(`${file}: fayl chala (${b.length} / ${total})`)
  const j = JSON.parse(b.toString('utf8', 20, 20 + cl)), body = 20 + cl
  const view = (id) => { const v = j.bufferViews[id]; return [body + (v.byteOffset || 0), v.byteLength] }
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, S = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }
  const read = (id) => {
    const a = j.accessors[id], [o] = view(a.bufferView), n = N[a.type], s = S[a.componentType], st = a.byteStride || n * s, out = new (a.componentType === 5126 ? Float32Array : Uint32Array)(a.count * n)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) { const p = o + (a.byteOffset || 0) + i * st + k * s; out[i * n + k] = a.componentType === 5126 ? b.readFloatLE(p) : a.componentType === 5123 ? b.readUInt16LE(p) : a.componentType === 5125 ? b.readUInt32LE(p) : b[p] }
    return out
  }
  const images = {}
  for (const [k, im] of Object.entries(j.images || {})) { const e = im.extensions?.KHR_binary_glTF; if (e) { const [o, l] = view(e.bufferView); images[k] = { data: b.subarray(o, o + l), mime: e.mimeType } } else if (im.uri?.startsWith('data:') && im.uri.length > 10) images[k] = { data: Buffer.from(im.uri.split(',')[1], 'base64'), mime: im.uri.slice(5, im.uri.indexOf(';')) } }
  const mats = Object.fromEntries(Object.entries(j.materials || {}).map(([k, m]) => {
    const v = m.values || {}, d = v.diffuse, tex = typeof d === 'string' ? j.textures[d].source : null
    return [k, { name: m.name, tex, color: Array.isArray(d) ? d : [1, 1, 1, 1], opacity: v.transparency ?? (Array.isArray(d) ? d[3] : 1) }]
  }))
  const parts = [], seen = new Set()
  const walk = (id, parent) => {
    const n = j.nodes[id]; if (!n) return
    const m = new Matrix4()
    if (n.matrix) m.fromArray(n.matrix); else m.compose(new Vector3(...(n.translation || [0, 0, 0])), new Quaternion(...(n.rotation || [0, 0, 0, 1])), new Vector3(...(n.scale || [1, 1, 1])))
    m.premultiply(parent)
    for (const mid of n.meshes || []) j.meshes[mid].primitives.forEach((p) => {
      if ((p.mode ?? 4) !== 4) return
      const pos = read(p.attributes.POSITION), nor = p.attributes.NORMAL ? read(p.attributes.NORMAL) : null, uv = p.attributes.TEXCOORD_0 ? read(p.attributes.TEXCOORD_0) : null
      const idx = p.indices ? read(p.indices) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), v = new Vector3(), nm = new Matrix3().getNormalMatrix(m)
      const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]
      for (let i = 0; i < pos.length; i += 3) { v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(m); v.toArray(pos, i); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i + k]); max[k] = Math.max(max[k], pos[i + k]) } if (nor) { v.set(nor[i], nor[i + 1], nor[i + 2]).applyMatrix3(nm).normalize(); v.toArray(nor, i) } }
      if (m.determinant() < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t }
      const key = p.material + idx.length + [...min, ...max].map((x) => x.toFixed(3)).join()
      if (seen.has(key)) return // bir xil qism ikki marta yozilgan
      seen.add(key); parts.push({ name: n.name || id, mat: p.material, pos, nor, uv, idx, min, max })
    })
    for (const c of n.children || []) walk(c, m)
  }
  for (const r of j.scenes[j.scene || Object.keys(j.scenes)[0]].nodes) walk(r, new Matrix4())
  return { parts, mats, images }
}

export function writeGLB2(file, { parts, mats, images }, fs) {
  const chunks = []; let off = 0
  const views = [], accessors = [], add = (buf, target) => { const pad = (4 - (buf.length % 4)) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, ...(target && { target }) }); chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return views.length - 1 }
  const raw = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)
  const acc = (a, type, ct, target, extra) => { accessors.push({ bufferView: add(raw(a), target), componentType: ct, count: a.length / { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], type, ...extra }); return accessors.length - 1 }
  const imgKeys = Object.keys(images), matKeys = Object.keys(mats)
  const j = { asset: { version: '2.0', generator: 'airaport tools', copyright: 'FlightGear / FGMEMBERS, Flightradar24. GPL-2.0' }, scene: 0, scenes: [{ nodes: parts.map((_, i) => i) }],
    nodes: parts.map((p, i) => ({ name: p.name, mesh: i })),
    meshes: parts.map((p) => {
      const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.pos.length; i++) { const k = i % 3; if (p.pos[i] < min[k]) min[k] = p.pos[i]; if (p.pos[i] > max[k]) max[k] = p.pos[i] }
      const small = p.pos.length / 3 < 65536, idx = small ? Uint16Array.from(p.idx) : p.idx
      return { primitives: [{ attributes: { POSITION: acc(p.pos, 'VEC3', 5126, 34962, { min, max }), ...(p.nor && { NORMAL: acc(p.nor, 'VEC3', 5126, 34962) }), ...(p.uv && { TEXCOORD_0: acc(p.uv, 'VEC2', 5126, 34962) }) }, indices: acc(idx, 'SCALAR', small ? 5123 : 5125, 34963), material: matKeys.indexOf(p.mat) }] }
    }),
    materials: matKeys.map((k) => { const m = mats[k], t = m.tex && imgKeys.includes(m.tex); return { name: m.name, doubleSided: true, ...(m.opacity < 0.99 && { alphaMode: 'BLEND' }), pbrMetallicRoughness: { baseColorFactor: [...m.color.slice(0, 3), m.opacity], metallicFactor: 0.1, roughnessFactor: 0.45, ...(t && { baseColorTexture: { index: imgKeys.indexOf(m.tex) } }) } } }),
    ...(imgKeys.length && { images: imgKeys.map((k) => ({ name: k, bufferView: add(images[k].data), mimeType: images[k].mime })), textures: imgKeys.map((_, i) => ({ source: i })) }) }
  j.bufferViews = views; j.accessors = accessors; j.buffers = [{ byteLength: off }]
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)])
  const h = Buffer.alloc(20); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + off, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(off, 0); bh.write('BIN\0', 4); fs.writeFileSync(file, Buffer.concat([h, js, bh, ...chunks]))
}
