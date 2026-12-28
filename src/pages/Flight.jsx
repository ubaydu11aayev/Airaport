import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { AIRCRAFT, CLASS_UZ, seatPrice, seatsOf } from '../../shared/aircraft.js'
import AircraftViewer from '../components/AircraftViewer.jsx'
import CitySwitch from '../components/CitySwitch.jsx'
import ModeSwitch from '../components/ModeSwitch.jsx'
import TimeSwitch from '../components/TimeSwitch.jsx'
import SeatMap from '../components/SeatMap.jsx'
import { api, city, day, hm, som, STATUS, time, useApi, useStream } from '../lib.js'
import { useAuth } from '../auth.js'

export const regOf = (label) => 'UK-' + label.replace(/[^A-Z0-9]/gi, '').slice(-5).toUpperCase()
export default function Flight() {
  const { id } = useParams(), { user } = useAuth(), nav = useNavigate(), loc = useLocation()
  const { data: f, error, load } = useApi('/flights/' + id), { data: sd, load: loadSeats } = useApi(`/flights/${id}/seats`)
  const [pick, setPick] = useState(null), [mode, setMode] = useState('ext'), [sun, setSun] = useState('day'), [over, setOver] = useState(null), [err, setErr] = useState(''), [name, setName] = useState(user?.name || ''), [busy, setBusy] = useState(false), [left, setLeft] = useState(0)
  const until = useRef(0), pickRef = useRef(null)
  const live = useStream('seats', () => { loadSeats(); load() }, id)
  pickRef.current = pick
  // Sahifa yangilanganda avval tanlangan joyni tiklash; boshqa odam olgan bo'lsa tanlovni bekor qilish
  useEffect(() => {
    if (!sd || !f) return
    const mine = Object.keys(sd.seats).find((s) => sd.seats[s] === 'mine')
    if (mine && !busy) { until.current = Date.now() + sd.until - sd.now; if (mine !== pick) setPick(mine) }
    else if (pick && ['taken', 'held'].includes(sd.seats[pick])) { setPick(null); setErr('Tanlagan joyingizni boshqa yo‘lovchi oldi. Boshqasini tanlang.') }
  }, [sd, f])
  useEffect(() => {
    const t = setInterval(() => {
      const l = Math.max(0, Math.ceil((until.current - Date.now()) / 1000)); setLeft(l)
      if (until.current && !l) { until.current = 0; if (pickRef.current) { setPick(null); setErr('Joyni ushlab turish vaqti tugadi. Qayta tanlang.'); loadSeats() } }
    }, 500)
    return () => clearInterval(t)
  }, [loadSeats])
  if (error) return <section className="page"><p className="note bad">{error}</p></section>
  if (!f || !sd) return <p className="page">Reys yuklanmoqda…</p>

  const A = AIRCRAFT[f.type], seat = pick && seatsOf(f.type).find((s) => s.id === pick)
  const choose = async (s) => {
    const st = sd.seats[s.id]
    if (['taken', 'held', 'own'].includes(st)) return setErr(st === 'own' ? 'Bu joy sizniki.' : `${s.id} joyi band.`)
    if (busy) return
    setErr(''); const old = pick; setPick(s.id); if (mode === 'ext') setMode('cabin')
    if (!user || !f.bookable) return
    setBusy(true)
    try { const r = await api(`/flights/${id}/hold`, 'POST', { seat: s.id }); until.current = r.until; await loadSeats() } catch (e) { setPick(old); setErr(e.message); loadSeats() }
    setBusy(false)
  }
  const drop = async () => { until.current = 0; setPick(null); if (mode === 'seat' || mode === 'walk') setMode('cabin'); if (user) { try { await api(`/flights/${id}/hold`, 'DELETE') } catch (e) { setErr(e.message) } loadSeats() } }
  const book = async (e) => {
    e.preventDefault(); if (!user) return nav('/login', { state: { from: loc.pathname } })
    setBusy(true); setErr('')
    try { const r = await api('/bookings', 'POST', { flightId: f.id, seat: pick, passenger: name }); until.current = 0; nav('/tickets', { state: { ref: r.ref } }) } catch (x) { setErr(x.message); setBusy(false) }
  }
  return (
    <div className="flight">
      <section className="stage">
        <AircraftViewer type={f.type} route={f.origin + '-' + f.dest} seats={sd.seats} selected={pick} mode={mode} time={sun} over={over} reg={regOf(f.plane)} track={f.status === 'departed' ? { dep: f.est, arr: f.arr } : null} onPick={choose} />
        <div className="stage-top"><h1>{city(f.origin)} – {city(f.dest)}</h1><p>{f.number}, {A.name}</p></div><div className="tools"><CitySwitch value={over} onChange={setOver} start={f.dest} /><TimeSwitch value={sun} onChange={setSun} /></div>
        <ModeSwitch mode={mode} onChange={setMode} note={mode === 'seat' && !pick ? 'Namuna: deraza yonidagi joy. ' : ''} />
      </section>
      <aside className="panel">
        <dl className="facts">
          <div><dt>Uchish</dt><dd>{time(f.est, f.origin)}<small>{day(f.est, f.origin)}</small></dd></div>
          <div><dt>Qo‘nish</dt><dd>{time(f.arr, f.dest)}<small>{day(f.arr, f.dest)}</small></dd></div>
          <div><dt>Eshik</dt><dd>{f.gate}<small>{STATUS[f.status]}</small></dd></div>
        </dl>
        <details className="spec"><summary>Samolyot haqida</summary><p>Uzunligi {A.L} m, qanotlari {A.span} m, {f.seats} o‘rindiq, dvigateli {A.engine}, uchish masofasi {A.range} km gacha. Bu reys {f.km} km, {hm(f.dur)}.</p></details>
        <div className="legend"><span><i className="s free" />Bo‘sh</span><span><i className="s taken" />Band</span><span><i className="s held" />Tanlanmoqda</span><span><i className="s mine" />Siz</span><b className={live ? 'live on' : 'live'}>{live ? 'Jonli' : 'Ulanmoqda…'}</b></div>
        <SeatMap type={f.type} seats={sd.seats} selected={pick} onPick={choose} />
        <form className="book" onSubmit={book}>
          {err && <p className="note bad" role="alert">{err}</p>}
          {!f.bookable && <p className="note">Bu reysga bron yopilgan. Salonni ko‘rishingiz mumkin.</p>}
          {!seat && f.bookable && <p>{f.seats - f.sold} ta bo‘sh joy. Sxemadan yoki 3D salondan birini tanlang.</p>}
          {seat && <>
            <div className="chosen"><b>{seat.id}</b><span>{CLASS_UZ[seat.cls]}, {seat.window ? 'deraza yonida' : seat.aisle ? 'yo‘lak yonida' : 'o‘rtada'}{seat.exit && ', oyoq joyi keng'}<strong>{som(seatPrice(f.price, seat))}</strong></span>
              <button type="button" className="link" onClick={drop}>Bekor qilish</button></div>
            {f.bookable && user && <label>Yo‘lovchi ism-familiyasi<input id="passenger" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} autoComplete="name" /></label>}
            {f.bookable && <button className="btn" disabled={busy}>{!user ? 'Bron qilish uchun kiring' : left ? `Bron qilish (${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')})` : 'Bron qilish'}</button>}
          </>}
        </form>
      </aside>
    </div>
  )
}
