// Model fayli 3D kod (three.js) bilan bir vaqtda yuklanishi uchun alohida, kichik modul
const cache = new Map()
export function bytes(type, onPart) {
  if (!cache.has(type)) {
    const e = { part: 0, on: new Set() }
    e.done = (async () => {
      const r = await fetch(`/models/${type}.glb`); if (!r.ok) throw new Error('HTTP ' + r.status)
      const total = r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length'), list = []; let n = 0
      for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; list.push(value); n += value.length; if (total) { e.part = n / total; e.on.forEach((f) => f(e.part)) } }
      const out = new Uint8Array(n); let at = 0; for (const c of list) { out.set(c, at); at += c.length } return out.buffer
    })()
    e.done.catch(() => cache.delete(type)); cache.set(type, e)
  }
  const e = cache.get(type); if (onPart) { e.on.add(onPart); onPart(e.part) }
  return e.done
}
