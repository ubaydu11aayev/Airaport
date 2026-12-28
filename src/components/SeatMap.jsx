import { useEffect, useMemo, useRef } from 'react'
import { AIRCRAFT, CLASS_UZ, seatsOf } from '../../shared/aircraft.js'

const WORD = { taken: 'band', held: 'hozir tanlanmoqda', mine: 'siz tanlagan', own: 'sizning chiptangiz' }
export default function SeatMap({ type, seats, selected, onPick }) {
  const box = useRef()
  const rows = useMemo(() => { const m = new Map(); for (const s of seatsOf(type)) m.set(s.row, [...(m.get(s.row) || []), s]); return m }, [type])
  useEffect(() => { const b = box.current, e = selected && b.querySelector(`[data-s="${selected}"]`); if (e) { const r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.top < q.top + 30 || r.bottom > q.bottom - 30) b.scrollTop += r.top - q.top - q.height / 2 } }, [selected])
  return (
    <div className="map" ref={box} tabIndex={-1}><div className={'hull ab' + (AIRCRAFT[type].cabins.at(-1).blocks.join('').length > 9 ? 10 : AIRCRAFT[type].cabins.at(-1).blocks.length === 3 ? 9 : 6)}>
      {AIRCRAFT[type].cabins.map((c) => (
        <div key={c.cls} className={'cab ' + c.cls}>
          <h3>{CLASS_UZ[c.cls]}</h3>
          <div className="mrow cols" aria-hidden>{c.blocks.map((b, i) => <span className="blk" key={i}>{[...b].map((x) => <em key={x}>{x}</em>)}</span>)}</div>
          {Array.from({ length: c.to - c.from + 1 }, (_, i) => c.from + i).map((r) => {
            const list = rows.get(r); let k = 0
            return <div key={r} className={'mrow' + (list[0].exit ? ' exit' : '')}>{c.blocks.map((b, i) => <span className="blk" key={i}>{i === 1 && <i className="num">{r}</i>}{[...b].map(() => {
              const s = list[k++], st = s.id === selected ? 'mine' : seats[s.id] || 'free'
              return <button key={s.id} data-s={s.id} className={'s ' + st} disabled={['taken', 'held', 'own'].includes(st)} aria-pressed={s.id === selected} onClick={() => onPick(s)}
                title={`${s.id}, ${WORD[st] || 'bo‘sh'}`} aria-label={`${s.id}, ${CLASS_UZ[s.cls]}${s.window ? ', deraza yonida' : s.aisle ? ', yo‘lak yonida' : ''}${s.exit ? ', keng oyoq joyi' : ''}, ${WORD[st] || 'bo‘sh'}`} />
            })}</span>)}</div>
          })}
        </div>))}
    </div></div>
  )
}
