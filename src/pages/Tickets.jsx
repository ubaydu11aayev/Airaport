import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Plane, Printer } from 'lucide-react'
import QR from 'qrcode'
import { AIRCRAFT, CLASS_UZ, seatsOf } from '../../shared/aircraft.js'
import { AIRPORTS } from '../../shared/airports.js'
import { api, city, day, som, STATUS, time, useApi, useStream } from '../lib.js'

function Pass({ b, onCancel }) {
  const f = b.flight, [qr, setQr] = useState(''), seat = seatsOf(f.type).find((s) => s.id === b.seat)
  useEffect(() => { QR.toDataURL(b.ref, { margin: 0, width: 280, color: { dark: '#0a2733' } }).then(setQr) }, [b.ref])
  const can = b.status === 'booked' && (f.bookable || f.status === 'cancelled')
  return (
    <article className={'pass ' + b.status}>
      <div className="pass-main">
        <header><b>SkyPort</b><span>{f.number}</span><span>{b.status === 'cancelled' ? 'Chipta bekor qilingan' : b.status === 'checked_in' ? 'Ro‘yxatdan o‘tgan' : STATUS[f.status]}</span></header>
        <div className="route"><div><strong>{f.origin}</strong><span>{city(f.origin)}</span></div><i><Plane size={26} /></i><div><strong>{f.dest}</strong><span>{city(f.dest)}</span></div></div>
        <dl><div className="w"><dt>Yo‘lovchi</dt><dd>{b.passenger}</dd></div><div><dt>Sana</dt><dd>{day(f.est, f.origin)}</dd></div><div><dt>Uchish</dt><dd>{time(f.est, f.origin)}</dd></div><div><dt>Eshik</dt><dd>{f.gate}</dd></div><div><dt>Sinf</dt><dd>{CLASS_UZ[seat?.cls]}</dd></div><div className="w"><dt>Samolyot</dt><dd>{AIRCRAFT[f.type].name}</dd></div><div><dt>Narxi</dt><dd>{som(b.price)}</dd></div></dl>
      </div>
      <div className="stub"><div><span>Joy</span><strong>{b.seat}</strong></div>{qr && <img src={qr} alt={`QR kod: ${b.ref}`} />}<b>{b.ref}</b></div>
      <footer><Link to={'/flight/' + f.id}>Samolyotni ko‘rish</Link>{b.status !== 'cancelled' && <button className="link" onClick={() => print()}><Printer size={16} /> Chop etish</button>}{can && <button className="link bad" onClick={() => onCancel(b)}>Chiptani bekor qilish</button>}</footer>
    </article>
  )
}
export default function Tickets() {
  const { data, error, load } = useApi('/bookings'), ref = useLocation().state?.ref, [err, setErr] = useState('')
  useStream('board', load)
  const cancel = async (b) => { if (!confirm(`${b.flight.number} reysidagi ${b.seat} joyi bekor qilinsinmi?`)) return; try { setErr(''); await api('/bookings/' + b.id, 'DELETE') } catch (e) { setErr(e.message) } load() }
  return (
    <section className="page">
      <h1>Chiptalarim</h1>
      {ref && <p className="note ok" role="status">Joyingiz bron qilindi. Bron kodi: <b>{ref}</b></p>}
      {(error || err) && <p className="note bad" role="alert">{error || err}</p>}
      {data && !data.length && <p className="empty">Hali chiptangiz yo‘q. <Link to="/search">Reys tanlang</Link></p>}
      <div className="passes">{data?.map((b) => <Pass key={b.id} b={b} onCancel={cancel} />)}</div>
      {data?.length > 0 && <p className="fine">Vaqtlar uchish aeroportining mahalliy vaqtida. {AIRPORTS.TAS.name} uchun sinov loyihasi, chiptalar haqiqiy emas.</p>}
    </section>
  )
}
