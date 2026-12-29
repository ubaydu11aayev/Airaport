import { useEffect, useRef, useState } from 'react'
import { bytes } from '../three/bytes.js'
import { city } from '../lib.js'
import { CLASS_UZ } from '../../shared/aircraft.js'

// Telefon uchun yurish dastagi
function Stick({ scene }) {
  const [p, setP] = useState([0, 0]), box = useRef()
  const move = (e) => { const b = box.current.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n; setP([x, y]); if (scene.current) scene.current.move = { x, y: -y } }
  const stop = () => { setP([0, 0]); if (scene.current) scene.current.move = { x: 0, y: 0 } }
  useEffect(() => stop, [])
  return <div className="stick" ref={box} aria-label="Yurish dastagi" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e) }} onPointerMove={(e) => e.buttons && move(e)} onPointerUp={stop} onPointerCancel={stop}><i style={{ transform: `translate(${p[0] * 34}px,${p[1] * 34}px)` }} /></div>
}
const LABEL = { taken: 'Band', held: 'Hozir tanlanmoqda', mine: 'Siz tanlagan joy', own: 'Sizning chiptangiz' }
export default function AircraftViewer({ type, route, seats, selected, mode = 'ext', time = 'day', reg, track, over = null, onPick, hero }) {
  const box = useRef(), scene = useRef(), pick = useRef(onPick), shown = useRef(''), lib = useRef()
  const [status, setStatus] = useState('load'), [tip, setTip] = useState(null), [geo, setGeo] = useState(null), [talk, setTalk] = useState(null), [tryN, setTry] = useState(0), [cab, setCab] = useState(false), [part, setPart] = useState(0), [why, setWhy] = useState('')
  pick.current = onPick
  const seatsRef = useRef({}); seatsRef.current = { seats, selected }
  useEffect(() => {
    let dead = false, again = 0
    const fail = (kind) => {
      if (dead) return
      // birinchi marta o'zi qayta urinadi; sayt yangilangan bo'lsa, eski bo'laklar o'rniga sahifani bir marta yangilaydi
      if (kind === 'net' && Date.now() - (+sessionStorage.getItem('qayta') || 0) > 60000) { sessionStorage.setItem('qayta', Date.now()); return location.reload() }
      setWhy(kind); setStatus('fail'); if (tryN === 0 && kind !== 'net') again = setTimeout(() => setTry(1), 1500)
    }
    setStatus('load'); setCab(false); setPart(0)
    // model fayli 3D kod bilan bir vaqtda yuklana boshlaydi
    bytes(type, (p) => !dead && setPart(p)).catch(() => {})
    Promise.all([import('../three/scene.js'), document.fonts?.load('900 40px "Overpass Variable"')]).then(async ([m]) => {
      const model = await m.loadModel(type)
      if (dead) return
      lib.current = m
      scene.current = new m.AircraftScene(box.current, { type, model, onLost: () => fail('gl'), onTalk: setTalk, route: route?.split('-'), reg, time, hero, track, onGeo: hero ? null : setGeo, onPick: (s) => pick.current?.(s), onHover: setTip })
      if (import.meta.env.DEV) window.__scene = scene.current
      shown.current = type + route; setStatus('ok')
      if (hero) return
      // samolyot ko'rindi: endi salon, yo'lovchilar va ekipaj
      const [kit, crew] = await Promise.all([m.loadKit(), m.loadCrew()])
      if (dead) return
      scene.current.addCabin(kit, crew); setCab(true)
    }).catch((e) => { console.error(e); fail(e.kind || (/import|fetch|module/i.test(e.message) ? 'net' : 'other')) })
    return () => { dead = true; clearTimeout(again); scene.current?.dispose(); scene.current = null }
  }, [hero, tryN])
  // Model almashsa: avval GLB, keyin sahna. Tez-tez bosilganda faqat oxirgisi ko'rsatiladi
  useEffect(() => {
    if (status !== 'ok' || shown.current === type + route) return
    let stale = false
    lib.current.loadModel(type).then((model) => { if (stale || !scene.current) return; shown.current = type + route; scene.current.load(type, route?.split('-'), reg, model); if (!hero) scene.current.setSeats(seatsRef.current.seats || {}, seatsRef.current.selected) })
    return () => { stale = true }
  }, [status, type, route])
  useEffect(() => { if (status === 'ok') scene.current.setTime(time) }, [status, time])
  useEffect(() => { if (status === 'ok' && !hero) scene.current.setCity(over) }, [status, over, hero])
  useEffect(() => { if (status === 'ok' && !hero && shown.current === type + route) scene.current.setSeats(seats || {}, selected) }, [status, seats, selected, hero, type])
  useEffect(() => { if (status === 'ok' && !hero && (cab || mode === 'ext')) { scene.current.go(mode); setTip(null); setTalk(null) } }, [status, mode, hero, mode === 'ext' ? null : cab, mode === 'ext' ? null : selected])
  return (
    <div className="viewer" ref={box} role="img" aria-label="Samolyotning uch o‘lchamli ko‘rinishi">
      {status === 'load' && !hero && <p className="viewer-msg">Samolyot yuklanmoqda…{part > 0 && ` ${Math.round(part * 100)}%`}</p>}
      {status === 'ok' && !hero && !cab && mode !== 'ext' && <p className="talk" role="status"><b>Biroz kuting</b>Salon va yo‘lovchilar yuklanmoqda…</p>}
      {status === 'fail' && !hero && <div className="viewer-msg"><p>{why === 'gl' ? 'Brauzer grafikani (WebGL) o‘chirib qo‘ygan. Ko‘pincha xotira kam qolganda shunday bo‘ladi. Brauzerni butunlay yopib, qaytadan oching.' : why === 'net' ? '3D fayllar yuklanmadi. Internetni tekshirib, sahifani yangilang.' : '3D ko‘rinish ochilmadi. Sahifani yangilab ko‘ring.'} Joyni sxemadan ham tanlash mumkin.<br /><button className="btn" onClick={() => setTry((n) => n + 1)}>Qayta urinish</button></p></div>}
      {geo && <p className="geo"><b>{geo.city ? city(geo.city) + ' ustida' : geo.near === geo.to && geo.nearKm < 60 ? city(geo.to) + ' yaqinida' : `${city(geo.to)}gacha ${geo.left} km`}</b> <span>{Math.abs(geo.lat).toFixed(2)}° {geo.lat >= 0 ? 'sh.k.' : 'j.k.'}, {Math.abs(geo.lon).toFixed(2)}° {geo.lon >= 0 ? 'shq.u.' : 'g‘.u.'}, {geo.city ? `yerdan ${geo.agl} m, ${geo.homes} ta bino` : `${geo.alt} m`}{geo.real ? ', hozirgi joyi' : ''}</span></p>}
      {(geo?.ok || hero) && <small className="credit">Yer: Sentinel-2 cloudless 2016, <a href="https://s2maps.eu" target="_blank" rel="noreferrer">EOX</a> (Copernicus), CC BY 4.0. Relyef: AWS Terrain Tiles. Tungi chiroqlar: NASA.{over && <> Binolar: <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a>, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></>}</small>}
      {talk && <p className="talk" role="status"><b>{talk.who}</b>{talk.text}</p>}
      {mode === 'walk' && cab && <Stick scene={scene} />}
      {tip && <div className="tip" style={{ left: tip.x, top: tip.y }}><b>{tip.seat.id}</b> {CLASS_UZ[tip.seat.cls]}<br />{LABEL[seats?.[tip.seat.id]] || 'Bo‘sh'}</div>}
    </div>
  )
}
