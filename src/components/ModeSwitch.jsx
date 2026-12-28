import { Armchair, Footprints, Plane, Rows3, Gauge } from 'lucide-react'
export const MODES = [['ext', 'Tashqaridan', Plane], ['cabin', 'Salon', Rows3], ['seat', 'O‘rindiqdan', Armchair], ['walk', 'Turib yurish', Footprints], ['pilot', 'Kabina', Gauge]]
export const HINT = { ext: 'Aylantirish uchun suring', cabin: 'O‘rindiqni bosib tanlang, aylantirish uchun suring', seat: 'Atrofga qarash uchun suring', walk: 'W A S D, strelkalar yoki dastak bilan yuring, qarash uchun suring', pilot: 'Atrofga qarash uchun suring' }
export default function ModeSwitch({ mode, onChange, note = '' }) {
  return <div className="stage-bot"><p>{note}{HINT[mode]}</p><div className="seg" role="group" aria-label="Ko‘rinish">{MODES.map(([k, l, I]) => <button key={k} aria-pressed={mode === k} onClick={(e) => { onChange(k); e.currentTarget.blur() }}><I size={18} /> {l}</button>)}</div></div>
}
