// O'tirgan holatda bukilgan odamlarni (Microsoft Rocketbox, MIT) bitta people.glb ga yig'adi: node tools/pack-people.mjs <papka>
import fs from 'node:fs'
import { writeGLB2 } from './gltf1.mjs'
const dir = process.argv[2], OUT = 'public/models/' + (process.argv[3] || 'people') + '.glb', parts = [], mats = {}, images = {}
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.bin')).sort()) {
  const id = f.slice(0, -4), b = fs.readFileSync(dir + '/' + f), F = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), map = new Map(), pos = [], nor = [], uv = [], idx = []
  for (let i = 0; i < F.length; i += 8) { const k = Array.from(F.subarray(i, i + 8), (x) => x.toFixed(3)).join(); let at = map.get(k); if (at === undefined) { at = pos.length / 3; map.set(k, at); pos.push(F[i], F[i + 1], F[i + 2]); nor.push(F[i + 3], F[i + 4], F[i + 5]); uv.push(F[i + 6], F[i + 7]) } idx.push(at) }
  images[id] = { data: fs.readFileSync(`${dir}/${id}.jpg`), mime: 'image/jpeg' }; mats[id] = { name: id, tex: id, color: [1, 1, 1, 1], opacity: 1 }
  parts.push({ name: id, mat: id, pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), idx: Uint32Array.from(idx) }); console.log(id, idx.length / 3, 'uch', pos.length / 3, 'nuqta')
}
// uzoqdan ko'rinadigan yengil variant: nuqtalar 3 sm li katakka yig'iladi
for (const p of parts.slice()) {
  const G = 0.031, cell = new Map(), at = [], n = p.pos.length / 3
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.floor(p.pos[i * 3 + c] / G)).join() + '/' + (p.uv[i * 2] > 0.5) + Math.round(p.uv[i * 2] * 5) + Math.round(p.uv[i * 2 + 1] * 5); let c = cell.get(k); if (!c) cell.set(k, (c = { id: cell.size, s: new Float64Array(9) })); for (let q = 0; q < 3; q++) { c.s[q] += p.pos[i * 3 + q]; c.s[3 + q] += p.nor[i * 3 + q] } c.s[6] += p.uv[i * 2]; c.s[7] += p.uv[i * 2 + 1]; c.s[8]++; at.push(c.id) }
  const C = [...cell.values()].map((c) => c.s), idx = []
  for (let i = 0; i < p.idx.length; i += 3) { const a = at[p.idx[i]], b = at[p.idx[i + 1]], c = at[p.idx[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c) }
  const nor = C.flatMap((s) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; return [s[3] / l, s[4] / l, s[5] / l] })
  parts.push({ name: 'low-' + p.name, mat: p.mat, pos: Float32Array.from(C.flatMap((s) => [s[0] / s[8], s[1] / s[8], s[2] / s[8]])), nor: Float32Array.from(nor), uv: Float32Array.from(C.flatMap((s) => [s[6] / s[8], s[7] / s[8]])), idx: Uint32Array.from(idx) }); console.log('low-' + p.name, idx.length / 3)
}
writeGLB2(OUT, { parts, mats, images }, fs); console.log(fs.statSync(OUT).size)
