import { Moon, Sun, Sunset } from 'lucide-react'
const T = [['day', 'Kun', Sun], ['dusk', 'Shom', Sunset], ['night', 'Tun', Moon]]
export default function TimeSwitch({ value, onChange }) {
  return <div className="seg sky" role="group" aria-label="Kun vaqti">{T.map(([k, l, I]) => <button key={k} aria-pressed={k === value} aria-label={l} title={l} onClick={() => onChange(k)}><I size={19} /></button>)}</div>
}
