// AC3D (.ac) o'quvchi: qismlar dunyo koordinatasida, uchburchaklar ro'yxati
import { readFileSync } from 'node:fs'
export function readAC(file) {
  const L = readFileSync(file, 'latin1').split(/\r?\n/); let i = 0; const mats = [], parts = []
  if (!L[i++].startsWith('AC3D')) throw new Error('AC3D emas: ' + file)
  const q = (s) => s.match(/"([^"]*)"/)?.[1] ?? s.trim().split(/\s+/)[1]
  const object = (R, T) => {
    const o = { name: '', tex: null, rep: [1, 1], off: [0, 0], v: [], tris: [] }; let r = R, t = T, loc = null, rot = null
    for (;;) {
      const l = L[i++]; if (l === undefined) return
      if (l.startsWith('name')) o.name = q(l)
      else if (l.startsWith('data')) { let n = +l.split(' ')[1]; while (n > 0) n -= L[i++].length + 1 }
      else if (l.startsWith('texture ')) o.tex = q(l)
      else if (l.startsWith('texrep')) o.rep = l.split(/\s+/).slice(1).map(Number)
      else if (l.startsWith('texoff')) o.off = l.split(/\s+/).slice(1).map(Number)
      else if (l.startsWith('loc')) loc = l.split(/\s+/).slice(1).map(Number)
      else if (l.startsWith('rot')) rot = l.trim().split(/\s+/).slice(1).map(Number)
      else if (l.startsWith('numvert')) {
        const n = +l.split(/\s+/)[1]
        if (loc) t = [0, 1, 2].map((k) => T[k] + loc[0] * R[k] + loc[1] * R[3 + k] + loc[2] * R[6 + k])
        if (rot) r = Array.from({ length: 9 }, (_, z) => { const a = (z / 3) | 0, b = z % 3; return rot[a * 3] * R[b] + rot[a * 3 + 1] * R[3 + b] + rot[a * 3 + 2] * R[6 + b] })
        for (let k = 0; k < n; k++) { const p = L[i++].trim().split(/\s+/).map(Number); o.v.push([0, 1, 2].map((c) => p[0] * r[c] + p[1] * r[3 + c] + p[2] * r[6 + c] + t[c])) }
      } else if (l.startsWith('numsurf')) {
        for (let n = +l.split(/\s+/)[1]; n > 0; n--) {
          const f = parseInt(L[i++].split(/\s+/)[1], 16); let m = 0, w = L[i++]; if (w.startsWith('mat')) { m = +w.split(/\s+/)[1]; w = L[i++] }
          const c = +w.split(/\s+/)[1], ref = []; for (let k = 0; k < c; k++) { const p = L[i++].trim().split(/\s+/).map(Number); ref.push([p[0], p[1] * o.rep[0] + o.off[0], p[2] * o.rep[1] + o.off[1]]) }
          if ((f & 15) === 0) for (let k = 1; k < c - 1; k++) o.tris.push({ m, smooth: !!(f & 16), r: [ref[0], ref[k], ref[k + 1]] })
        }
      } else if (l.startsWith('kids')) {
        const n = +l.split(/\s+/)[1]
        if (!o.v.length) { if (loc) t = [0, 1, 2].map((k) => T[k] + loc[0] * R[k] + loc[1] * R[3 + k] + loc[2] * R[6 + k]); if (rot) r = Array.from({ length: 9 }, (_, z) => { const a = (z / 3) | 0, b = z % 3; return rot[a * 3] * R[b] + rot[a * 3 + 1] * R[3 + b] + rot[a * 3 + 2] * R[6 + b] }) }
        if (o.tris.length) parts.push(o)
        for (let k = 0; k < n; k++) { while (!L[i].startsWith('OBJECT')) i++; i++; object(r, t) }
        return
      }
    }
  }
  while (i < L.length) { const l = L[i++]; if (l.startsWith('MATERIAL')) { const n = l.match(/rgb ([\d. -]+?) *amb/)?.[1].trim().split(/\s+/).map(Number); mats.push({ name: q(l), color: n || [1, 1, 1], trans: +(l.match(/trans ([\d.]+)/)?.[1] || 0) }) } else if (l.startsWith('OBJECT')) object([1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0]) }
  return { mats, parts }
}
