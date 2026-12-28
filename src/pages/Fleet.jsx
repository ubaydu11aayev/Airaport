import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AIRCRAFT, seatsOf } from '../../shared/aircraft.js'
import AircraftViewer from '../components/AircraftViewer.jsx'
import CitySwitch from '../components/CitySwitch.jsx'
import ModeSwitch from '../components/ModeSwitch.jsx'
import TimeSwitch from '../components/TimeSwitch.jsx'

const ORDER = ['b777', 'a350', 'b787', 'b767', 'a321neo', 'a320neo', 'b737max', 'e190', 'atr72'].filter((t) => AIRCRAFT[t])
const REG = { b777: 'UK-SP77', a350: 'UK-SP35', b787: 'UK-SP78', b767: 'UK-SP76', a321neo: 'UK-SP21', a320neo: 'UK-SP20', b737max: 'UK-SP73', e190: 'UK-SP19', atr72: 'UK-SP72' }
// Salon bo'sh ko'rinmasligi uchun namuna yo'lovchilar
const sample = Object.fromEntries(ORDER.map((t) => [t, Object.fromEntries(seatsOf(t).filter((_, i) => (Math.sin(i * 91.7) * 9301) % 1 > 0.1).map((s) => [s.id, 'taken']))]))
const num = (n) => String(n).replace('.', ',')
export default function Fleet() {
  const [p, setP] = useSearchParams(), type = AIRCRAFT[p.get('model')] ? p.get('model') : 'b787', A = AIRCRAFT[type]
  const [mode, setMode] = useState('ext'), [over, setOver] = useState(p.get('shahar')), [sun, setSun] = useState(p.get('vaqt') || 'day')
  return (
    <div className="fleet">
      <div className="fleet-list"><h1>Samolyotlar</h1>
        {ORDER.map((t) => <button key={t} aria-pressed={t === type} onClick={() => setP({ model: t }, { replace: true })}><b>{AIRCRAFT[t].name}</b><small>{seatsOf(t).length} o‘rindiq, {AIRCRAFT[t].range} km</small></button>)}
      </div>
      <section className="stage">
        <AircraftViewer type={type} route="TAS-FEG" reg={REG[type]} seats={sample[type]} mode={mode} time={sun} over={over} />
        <div className="stage-top"><h1>{A.name}</h1>
          <dl className="spec-row"><div><dt>Uzunligi</dt><dd>{num(A.L)} m</dd></div><div><dt>Qanotlari</dt><dd>{num(A.span)} m</dd></div><div><dt>Tezligi</dt><dd>{A.speed} km/soat</dd></div><div><dt>Dvigateli</dt><dd>{A.engine}</dd></div></dl></div>
        <div className="tools"><CitySwitch value={over} onChange={setOver} /><TimeSwitch value={sun} onChange={setSun} /></div>
        <ModeSwitch mode={mode} onChange={setMode} />
      </section>
    </div>
  )
}
