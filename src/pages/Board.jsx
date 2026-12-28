import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, PlaneLanding, PlaneTakeoff } from 'lucide-react'
import { AIRCRAFT } from '../../shared/aircraft.js'
import { city, STATUS, time, useApi, useStream } from '../lib.js'

export default function Board() {
  const [dir, setDir] = useState('dep'), { data, error, load } = useApi('/board?dir=' + dir), [now, setNow] = useState(Date.now())
  const live = useStream('board', load), arr = dir === 'arr'
  useEffect(() => { const a = setInterval(() => setNow(Date.now()), 1000), b = setInterval(load, 30000); return () => { clearInterval(a); clearInterval(b) } }, [load])
  return (
    <div className="board">
      <div className="board-head">
        <h1>{arr ? 'Uchib kelish' : 'Uchib ketish'}</h1>
        <div className="seg" role="group" aria-label="Yo‘nalish">
          <button aria-pressed={!arr} onClick={() => setDir('dep')}><PlaneTakeoff size={18} /> Ketish</button>
          <button aria-pressed={arr} onClick={() => setDir('arr')}><PlaneLanding size={18} /> Kelish</button>
        </div>
        <div className="clock"><b>{time(now)}</b><span className={live ? 'live on' : 'live'}>{live ? 'Toshkent, jonli' : 'Ulanmoqda…'}</span></div>
      </div>
      {error && <p className="note bad">{error}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Vaqt</th><th>{arr ? 'Qayerdan' : 'Qayerga'}</th><th>Reys</th><th className="opt">Samolyot</th><th>Eshik</th><th>Holati</th><th><span className="sr">Amal</span></th></tr></thead>
          <tbody>{data?.map((f) => { const plan = arr ? f.dep + f.dur * 6e4 : f.dep; return (
            <tr key={f.id} className={'st-' + f.status}>
              <td className="tm">{f.delay && f.status !== 'cancelled' ? <><s>{time(plan)}</s> {time(arr ? f.arr : f.est)}</> : time(plan)}</td>
              <td className="to">{city(arr ? f.origin : f.dest)}</td><td>{f.number}</td><td className="opt">{AIRCRAFT[f.type].name}</td><td><b className="gate">{f.gate}</b></td>
              <td><span className="status">{STATUS[f.status]}</span></td>
              <td><Link to={'/flight/' + f.id} aria-label={`${f.number} reysini ochish`}>{f.bookable ? 'Joy tanlash' : 'Ko‘rish'} <ArrowRight size={16} /></Link></td>
            </tr>) })}</tbody>
        </table>
      </div>
      {!data && !error && <p>Reyslar yuklanmoqda…</p>}
    </div>
  )
}
