import { useState } from 'react'
import { AIRCRAFT } from '../../shared/aircraft.js'
import { api, city, STATUS, time, useApi, useStream } from '../lib.js'

function Editor({ f, done }) {
  const [v, setV] = useState({ gate: f.gate, delay: f.delay, override: f.override || '' }), [m, setM] = useState(null)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const save = async (e) => { e.preventDefault(); if (v.override === 'cancelled' && f.override !== 'cancelled' && !confirm(`${f.number} reysi bekor qilinsinmi?`)) return; try { await api('/staff/flights/' + f.id, 'PATCH', { ...v, delay: Number(v.delay) }); setM(['ok', 'Saqlandi, tablo yangilandi']); done() } catch (x) { setM(['bad', x.message]) } }
  return (
    <form className="inline" onSubmit={save}>
      <label>Eshik<input value={v.gate} onChange={set('gate')} size={4} /></label>
      <label>Kechikish, daqiqa<input type="number" min="0" max="1440" step="5" value={v.delay} onChange={set('delay')} /></label>
      <label>Holat<select value={v.override} onChange={set('override')}><option value="">Vaqtga qarab</option><option value="boarding">Chiqishni boshlash</option><option value="cancelled">Bekor qilish</option></select></label>
      <button className="btn">Saqlash</button>{m && <p className={'note ' + m[0]} role="status">{m[1]}</p>}
    </form>
  )
}
export default function Staff() {
  const { data, error, load } = useApi('/staff/flights'), [id, setId] = useState(null), [q, setQ] = useState(''), [m, setM] = useState(null)
  useStream('board', load)
  const f = data?.find((x) => x.id === id) || data?.find((x) => ['ontime', 'delayed', 'boarding'].includes(x.status)) || data?.[0]
  const ppl = useApi(f ? `/staff/flights/${f.id}/passengers` : null)
  const check = async (ref) => { try { const r = await api('/staff/checkin', 'POST', { ref }); setM(['ok', `${r.passenger}, ${r.seat}: ro‘yxatdan o‘tdi`]); if (r.flight_id !== f.id) setId(r.flight_id); else ppl.load() } catch (e) { setM(['bad', e.message]) } }
  const done = ppl.data?.filter((p) => p.status === 'checked_in').length || 0
  const list = ppl.data?.filter((p) => !q || (p.passenger + p.seat + p.ref).toLowerCase().includes(q.toLowerCase()))
  return (
    <section className="page">
      <div className="head"><h1>Xodim paneli</h1>
        <form className="inline" onSubmit={(e) => { e.preventDefault(); const i = e.currentTarget.ref; if (i.value.trim()) check(i.value); e.currentTarget.reset() }}><label>Bron kodi<input name="ref" autoComplete="off" placeholder="QR ostidagi kod" /></label><button className="btn">Ro‘yxatdan o‘tkazish</button></form></div>
      {m && <p className={'note ' + m[0]} role="status">{m[1]}</p>}{error && <p className="note bad">{error}</p>}
      {f && <div className="split">
        <ul className="pick">{data.map((x) => <li key={x.id}><button aria-pressed={x.id === f.id} onClick={() => setId(x.id)}><b>{time(x.est)}</b><span>{city(x.origin)} – {city(x.dest)}<small>{x.number}, {STATUS[x.status]}</small></span></button></li>)}</ul>
        <div>
          <h2>{f.number}: {city(f.origin)} – {city(f.dest)}</h2><p>{AIRCRAFT[f.type].name}, {f.plane}. {STATUS[f.status]}.</p>
          <Editor key={f.id} f={f} done={load} />
          <div className="head"><p><b>{done}</b> / {ppl.data?.length || 0} yo‘lovchi ro‘yxatdan o‘tgan</p><label className="q">Qidirish<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ism, joy yoki kod" /></label></div>
          <div className="scroll tall"><table className="tbl"><thead><tr><th>Joy</th><th>Yo‘lovchi</th><th>Kod</th><th>Holat</th></tr></thead><tbody>{list?.map((p) => <tr key={p.id}><td><b>{p.seat}</b></td><td>{p.passenger}</td><td>{p.ref}</td><td>{p.status === 'checked_in' ? 'O‘tgan' : <button className="btn small" onClick={() => check(p.ref)}>O‘tkazish</button>}</td></tr>)}</tbody></table></div>
        </div>
      </div>}
    </section>
  )
}
