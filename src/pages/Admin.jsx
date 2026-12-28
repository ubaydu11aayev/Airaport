import { useState } from 'react'
import { AIRCRAFT, seatsOf } from '../../shared/aircraft.js'
import { AIRPORTS } from '../../shared/airports.js'
import { api, city, day, ROLE, som, time, useApi, ymd } from '../lib.js'
import { useAuth } from '../auth.js'

const TABS = { stats: 'Statistika', flights: 'Reyslar', planes: 'Samolyotlar', users: 'Foydalanuvchilar' }
const useAct = (load) => { const [m, setM] = useState(null); return [m, async (fn, ok) => { try { await fn(); setM(['ok', ok]); load(); return true } catch (e) { setM(['bad', e.message]); return false } }] }
const Note = ({ m }) => m && <p className={'note ' + m[0]} role="status">{m[1]}</p>

function Stats() {
  const { data: d, error } = useApi('/admin/stats')
  if (error) return <Note m={['bad', error]} />
  if (!d) return <p>Yuklanmoqda…</p>
  return <>
    <dl className="kpi"><div><dt>Kelgusi 7 kun tushumi</dt><dd>{(d.revenue / 1e9).toFixed(1).replace('.', ',')} mlrd so‘m</dd></div><div><dt>Band joylar</dt><dd>{Math.round((d.sold / Math.max(1, d.seats)) * 100)}%</dd></div><div><dt>Reyslar</dt><dd>{d.flights}</dd></div><div><dt>Foydalanuvchilar</dt><dd>{d.users}</dd></div></dl>
    <h2>Yo‘nalishlar bo‘yicha band joylar, ikki tomonga</h2>
    <ul className="bars">{d.routes.map((r) => { const p = Math.round((r.sold / r.seats) * 100); return <li key={r.code}><span>{city(r.code)}</span><i><b style={{ width: p + '%' }} /></i><em>{p}%</em><small>{r.sold} / {r.seats}</small></li> })}</ul>
  </>
}
const blank = () => ({ number: 'SP ', origin: 'TAS', dest: 'IST', dep: '', gate: 'B1', airplane_id: '', price: 3250000 })
function Flights() {
  const { data, error, load } = useApi('/admin/flights'), planes = useApi('/admin/airplanes').data, [v, setV] = useState(null), [q, setQ] = useState(''), [m, act] = useAct(load)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const save = async (e) => { e.preventDefault(); const body = { ...v, dep: Date.parse(v.dep + ':00+05:00'), price: Number(v.price), airplane_id: Number(v.airplane_id || planes[0]?.id) }; if (await act(() => api('/admin/flights' + (v.id ? '/' + v.id : ''), v.id ? 'PUT' : 'POST', body), v.id ? 'Reys yangilandi' : 'Reys qo‘shildi')) setV(null) }
  const edit = (f) => { setV({ id: f.id, number: f.number, origin: f.origin, dest: f.dest, dep: `${ymd(f.dep)}T${time(f.dep)}`, gate: f.gate, airplane_id: f.airplane_id, price: f.price }); scrollTo({ top: 0, behavior: 'smooth' }) }
  const ports = Object.entries(AIRPORTS).map(([c, a]) => <option key={c} value={c}>{a.city}</option>)
  const list = data?.filter((f) => (f.number + city(f.origin) + city(f.dest) + day(f.dep)).toLowerCase().includes(q.toLowerCase()))
  return <>
    <Note m={error ? ['bad', error] : m} />
    {v ? <form className="grid-form" onSubmit={save}><h2>{v.id ? 'Reysni tahrirlash' : 'Yangi reys'}</h2>
      <label>Reys raqami<input value={v.number} onChange={set('number')} required /></label><label>Qayerdan<select value={v.origin} onChange={set('origin')}>{ports}</select></label><label>Qayerga<select value={v.dest} onChange={set('dest')}>{ports}</select></label>
      <label>Uchish, Toshkent vaqti<input type="datetime-local" value={v.dep} onChange={set('dep')} required /></label><label>Samolyot<select value={v.airplane_id} onChange={set('airplane_id')}>{planes?.map((p) => <option key={p.id} value={p.id}>{p.label}, {AIRCRAFT[p.type].name}</option>)}</select></label>
      <label>Eshik<input value={v.gate} onChange={set('gate')} required /></label><label>Ekonom narxi, so‘m<input type="number" min="1" value={v.price} onChange={set('price')} required /></label>
      <div className="acts"><button className="btn">Saqlash</button><button type="button" className="btn ghost" onClick={() => setV(null)}>Yopish</button></div></form>
      : <div className="head"><button className="btn" onClick={() => setV(blank())}>Reys qo‘shish</button><label className="q">Qidirish<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shahar, reys yoki sana" /></label></div>}
    <div className="scroll tall"><table className="tbl"><thead><tr><th>Reys</th><th>Yo‘nalish</th><th>Uchish</th><th>Samolyot</th><th>Band</th><th>Narx</th><th><span className="sr">Amallar</span></th></tr></thead><tbody>
      {list?.map((f) => <tr key={f.id}><td><b>{f.number}</b></td><td>{city(f.origin)} – {city(f.dest)}</td><td>{day(f.dep)}, {time(f.dep)}</td><td>{f.plane}</td><td>{f.sold}/{f.seats}</td><td>{som(f.price)}</td><td className="acts"><button className="link" onClick={() => edit(f)}>Tahrirlash</button><button className="link bad" onClick={() => confirm(`${f.number} reysi o‘chirilsinmi?`) && act(() => api('/admin/flights/' + f.id, 'DELETE'), 'Reys o‘chirildi')}>O‘chirish</button></td></tr>)}</tbody></table></div>
  </>
}
function Planes() {
  const { data, load } = useApi('/admin/airplanes'), [m, act] = useAct(load)
  const add = async (e) => { e.preventDefault(); const f = e.currentTarget; if (await act(() => api('/admin/airplanes', 'POST', Object.fromEntries(new FormData(f))), 'Samolyot qo‘shildi')) f.reset() }
  return <><form className="inline" onSubmit={add}><label>Model<select name="type">{Object.entries(AIRCRAFT).map(([k, a]) => <option key={k} value={k}>{a.name}</option>)}</select></label><label>Nomi<input name="label" required placeholder="A320-3" /></label><button className="btn">Qo‘shish</button></form><Note m={m} />
    <div className="scroll"><table className="tbl"><thead><tr><th>Nomi</th><th>Model</th><th>O‘rindiq</th><th>Reyslar</th><th><span className="sr">Amal</span></th></tr></thead><tbody>{data?.map((p) => <tr key={p.id}><td><b>{p.label}</b></td><td>{AIRCRAFT[p.type].name}</td><td>{seatsOf(p.type).length}</td><td>{p.flights}</td><td><button className="link bad" onClick={() => confirm(`${p.label} o‘chirilsinmi?`) && act(() => api('/admin/airplanes/' + p.id, 'DELETE'), 'Samolyot o‘chirildi')}>O‘chirish</button></td></tr>)}</tbody></table></div></>
}
function Users() {
  const { data, load } = useApi('/admin/users'), { user } = useAuth(), [m, act] = useAct(load)
  return <><Note m={m} /><div className="scroll"><table className="tbl"><thead><tr><th>Ism</th><th>Email</th><th>Chiptalar</th><th>Rol</th></tr></thead><tbody>{data?.map((u) => <tr key={u.id}><td><b>{u.name}</b></td><td>{u.email}</td><td>{u.tickets}</td><td><select aria-label={u.name + ' roli'} value={u.role} disabled={u.id === user.id} onChange={(e) => act(() => api('/admin/users/' + u.id, 'PATCH', { role: e.target.value }), 'Rol o‘zgartirildi')}>{Object.entries(ROLE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td></tr>)}</tbody></table></div></>
}
const VIEW = { stats: Stats, flights: Flights, planes: Planes, users: Users }
export default function Admin() {
  const [t, setT] = useState('stats'), V = VIEW[t]
  return <section className="page"><div className="head"><h1>Admin panel</h1><div className="seg line" role="group" aria-label="Bo‘lim">{Object.entries(TABS).map(([k, l]) => <button key={k} aria-pressed={k === t} onClick={() => setT(k)}>{l}</button>)}</div></div><V /></section>
}
