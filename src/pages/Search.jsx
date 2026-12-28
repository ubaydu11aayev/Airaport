import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeftRight, Plane } from 'lucide-react'
import { AIRCRAFT } from '../../shared/aircraft.js'
import { AIRPORTS } from '../../shared/airports.js'
import { city, day, dayName, hm, som, time, useApi, ymd } from '../lib.js'

export default function Search() {
  const [p, setP] = useSearchParams(), from = p.get('from') || 'TAS', to = p.get('to') || 'IST', date = p.get('date') || ymd(Date.now() + 864e5, from)
  const { data, error } = useApi(`/search?from=${from}&to=${to}&date=${date}`)
  const go = (o) => { const n = { from, to, date, ...o }; if (n.from !== 'TAS' && n.to !== 'TAS') { if (o.from) n.to = 'TAS'; else n.from = 'TAS' } if (n.from === n.to) n.to = n.from === 'TAS' ? 'IST' : 'TAS'; setP(n) }
  const opt = Object.entries(AIRPORTS).map(([c, a]) => <option key={c} value={c}>{a.city} ({c})</option>)
  return (
    <>
      <section className="find">
        <h1>Qayerga uchamiz?</h1>
        <div className="find-form">
          <label>Qayerdan<select id="from" value={from} onChange={(e) => go({ from: e.target.value })}>{opt}</select></label>
          <button className="icon swap" onClick={() => go({ from: to, to: from })} aria-label="Yo‘nalishni almashtirish"><ArrowLeftRight size={20} /></button>
          <label>Qayerga<select id="to" value={to} onChange={(e) => go({ to: e.target.value })}>{opt}</select></label>
          <label>Sana<input id="date" type="date" value={date} min={ymd(Date.now(), from)} onChange={(e) => e.target.value && go({ date: e.target.value })} /></label>
        </div>
      </section>
      <section className="page">
        {error && <p className="note bad">{error}</p>}
        {data?.dates.length > 0 && <div className="days">{data.dates.map((d) => <button key={d} aria-pressed={d === date} onClick={() => go({ date: d })}>{dayName(d)}</button>)}</div>}
        {data && !data.flights.length && <p className="empty">{dayName(date)} kuni {city(from)}dan {city(to)}ga ochiq reys yo‘q. {data.dates.length ? 'Yuqoridagi kunlardan birini tanlang.' : 'Boshqa yo‘nalishni tanlang.'}</p>}
        <ul className="results">{data?.flights.map((f) => (
          <li key={f.id}>
            <div className="leg"><b>{time(f.est, f.origin)}</b><span>{city(f.origin)}</span></div>
            <div className="path"><span>{hm(f.dur)}</span><i><Plane size={18} /></i><span>{f.km} km, to‘xtovsiz</span></div>
            <div className="leg"><b>{time(f.arr, f.dest)}</b><span>{city(f.dest)}{ymd(f.arr, f.dest) !== ymd(f.est, f.origin) && `, ${day(f.arr, f.dest)}`}</span></div>
            <div className="craft"><b>{AIRCRAFT[f.type].name}</b><span>{f.number}, {f.seats - f.sold} ta bo‘sh joy</span></div>
            <div className="buy"><span>{som(f.price)}dan</span><Link className="btn" to={'/flight/' + f.id}>Joy tanlash</Link></div>
          </li>))}</ul>
      </section>
    </>
  )
}
