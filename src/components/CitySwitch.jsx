import { Building2, PlaneTakeoff } from 'lucide-react'
import { CITIES } from '../../shared/cities.js'
import { city } from '../lib.js'

// Baland parvoz yoki tanlangan shahar binolari ustida past uchish
export default function CitySwitch({ value, onChange, start = 'TAS' }) {
  return (
    <div className="seg over" role="group" aria-label="Uchish balandligi">
      <button aria-pressed={!value} onClick={() => onChange(null)} title="Baland parvoz" aria-label="Baland parvoz"><PlaneTakeoff size={19} /></button>
      <button aria-pressed={!!value} onClick={() => onChange(value || start)} title="Shahar ustida past uchish"><Building2 size={19} /> {!value && 'Shahar ustida'}</button>
      {value && <select aria-label="Shahar" value={value} onChange={(e) => onChange(e.target.value)}>{Object.keys(CITIES).map((c) => <option key={c} value={c}>{city(c)}</option>)}</select>}
    </div>
  )
}
