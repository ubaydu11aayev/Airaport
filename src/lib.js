import { useCallback, useEffect, useRef, useState } from 'react'
import { AIRPORTS } from '../shared/airports.js'

export async function api(path, method = 'GET', body) {
  let r
  try { r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }) }
  catch { throw new Error('Serverga ulanib bo‘lmadi. Internet yoki serverni tekshiring') }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(d.error || 'Xatolik yuz berdi'), { code: r.status })
  return d
}
export function useApi(path) {
  const [s, set] = useState({ data: null, error: null }), seq = useRef(0)
  const load = useCallback(() => { const n = ++seq.current; if (!path) return; return api(path).then((data) => n === seq.current && set({ data, error: null }), (e) => n === seq.current && set((o) => ({ ...o, error: e.message }))) }, [path])
  useEffect(() => { set({ data: null, error: null }); load() }, [load])
  return { ...s, load }
}
// Vercel'da doimiy ulanish yo'q: o'rniga qisqa oraliqda qayta so'raladi (__POLL__ yig'ish paytida qo'yiladi)
export const POLL = __POLL__
export function useStream(event, fn, flight) {
  const f = useRef(fn); f.current = fn
  const [live, setLive] = useState(false)
  useEffect(() => {
    if (POLL) {
      setLive(true); const tick = () => { if (!document.hidden) f.current() }, t = setInterval(tick, event === 'seats' ? 5000 : 30000)
      document.addEventListener('visibilitychange', tick); return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
    }
    const es = new EventSource('/api/stream' + (flight ? '?flight=' + flight : ''))
    es.addEventListener(event, () => f.current())
    es.onopen = () => { setLive(true); f.current() }
    es.onerror = () => setLive(false)
    return () => es.close()
  }, [event, flight])
  return live
}
export const time = (ms, code = 'TAS') => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: AIRPORTS[code].tz }).format(ms)
export const ymd = (ms, code = 'TAS') => new Intl.DateTimeFormat('en-CA', { timeZone: AIRPORTS[code].tz }).format(ms)
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
export const dayName = (s) => { const [, m, d] = s.split('-'); return `${+d}-${MON[m - 1]}` }
export const day = (ms, code) => dayName(ymd(ms, code))
export const som = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ') + ' so‘m'
export const hm = (m) => `${Math.floor(m / 60) ? Math.floor(m / 60) + ' soat ' : ''}${m % 60 ? (m % 60) + ' daqiqa' : ''}`.trim()
export const city = (c) => AIRPORTS[c]?.city || c
export const STATUS = { ontime: 'Vaqtida', delayed: 'Kechikmoqda', boarding: 'Chiqish boshlandi', closed: 'Eshik yopildi', departed: 'Uchib ketdi', landed: 'Qo‘ndi', cancelled: 'Bekor qilindi' }
export const ROLE = { passenger: 'Yo‘lovchi', staff: 'Xodim', admin: 'Admin' }
