import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { AIRCRAFT, seatsOf, seatPrice } from '../shared/aircraft.js'
import { distance } from '../shared/airports.js'

// Faqat mahalliy sinov uchun. Haqiqiy serverga qo'yishdan oldin o'zgartiring.
export const DEMO_USERS = [
  ['Demo Admin', 'admin@skyport.test', 'Admin-2026', 'admin'],
  ['Demo Xodim', 'xodim@skyport.test', 'Xodim-2026', 'staff'],
  ['Demo Yo‘lovchi', 'yolovchi@skyport.test', 'Yolovchi-2026', 'passenger'],
]
const PLANES = [['atr72', 'ATR-1'], ['atr72', 'ATR-2'], ['a320neo', 'A320-1'], ['a320neo', 'A320-2'], ['a321neo', 'A321-1'], ['b787', 'B787-1'], ['b787', 'B787-2']]
// 2-versiyada qo'shilgan samolyotlar
const PLANES2 = [['b737max', 'B737-1'], ['e190', 'E190-1'], ['b767', 'B767-1'], ['a350', 'A350-1'], ['b777', 'B777-1'], ['b777', 'B777-2']]
// yo'nalish, reys raqami, samolyot, Toshkent vaqti (soat), narx, eshik
const ROUTES = [
  ['SKD', 101, 1, 7.25, 420000, 'A1'], ['BHK', 103, 2, 8.5, 510000, 'A2'], ['UGC', 105, 1, 11.75, 640000, 'A1'],
  ['NCU', 107, 2, 13.25, 690000, 'A3'], ['SKD', 109, 1, 18.5, 420000, 'A1'], ['BHK', 111, 2, 20.25, 510000, 'A2'],
  ['IST', 201, 5, 6.5, 3250000, 'B4'], ['ALA', 203, 3, 9.25, 1450000, 'B1'], ['DXB', 205, 4, 10.5, 2650000, 'B2'],
  ['GYD', 207, 3, 15.5, 1950000, 'B1'], ['IST', 209, 5, 21.75, 3250000, 'B4'], ['ALA', 211, 4, 22.5, 1450000, 'B3'],
  ['FRA', 301, 6, 8, 5400000, 'C1'], ['ICN', 303, 7, 22, 5900000, 'C2'], ['LHR', 305, 6, 23.5, 6100000, 'C1'], ['JFK', 307, ['B777-1', 'B777-2'], 3.25, 9800000, 'C2'],
  ['FEG', 113, 'E190-1', 9, 380000, 'A4'], ['TMJ', 115, 'E190-1', 16, 560000, 'A4'], ['DEL', 213, 'B737-1', 12, 2100000, 'B5'], ['JED', 315, 'A350-1', 10.5, 4700000, 'C3'],
  ['IST', 217, ['B777-2', 'B777-1'], 14, 3450000, 'C5'], ['PEK', 311, 'A350-1', 21.5, 4300000, 'C3'], ['CDG', 309, 'B767-1', 7.5, 5600000, 'C4'], ['BKK', 313, 'B767-1', 23.5, 4900000, 'C4'],
]
const FIRST = ['Aziz', 'Dilnoza', 'Bekzod', 'Malika', 'Jasur', 'Nodira', 'Sardor', 'Gulnora', 'Otabek', 'Zilola', 'Rustam', 'Kamola', 'Sherzod', 'Feruza']
const LAST = ['Karimov', 'Rahimov', 'Yusupov', 'Aliyev', 'Tursunov', 'Ismoilov', 'Qodirov', 'Nazarov', 'Umarov', 'Saidov']
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const newRef = () => Array.from(randomBytes(6), (b) => ABC[b % 32]).join('')
// 8 belgili kod: tasodifiy baytlar bittalab emas, to'plam qilib olinadi
let pool = Buffer.alloc(0), at = 0
const seedRef = () => { if (at + 8 > pool.length) { pool = randomBytes(65536); at = 0 } let s = ''; for (let i = 0; i < 8; i++) s += ABC[pool[at++] % 32]; return s }
export const durationMin = (a, b, type) => Math.round((distance(a, b) / AIRCRAFT[type].speed * 60 + 28) / 5) * 5

const DAY = 864e5, TZ = 5 * 36e5, DAYS = Number(process.env.SEED_DAYS) || 10
// people: [ism, email, parol, rol]. Bulutda demo parollar ishlatilmaydi, ro'yxat tashqaridan beriladi
export async function seed({ all, get, batch }, people = DEMO_USERS) {
  const t0 = Date.now()
  if (!(await get('SELECT 1 x FROM users'))) for (const [n, e, p, r] of people) await batch([['INSERT INTO users(name,email,pass_hash,role,created_at) VALUES(?,?,?,?,?)', [n, e, await bcrypt.hash(p, 11), r, Date.now()]]])
  if ((await all('SELECT label FROM airplanes')).length < PLANES.length + PLANES2.length && !(await get("SELECT 1 x FROM airplanes WHERE label='B777-2'"))) await batch([...PLANES, ...PLANES2].map((p) => ['INSERT OR IGNORE INTO airplanes(type,label) VALUES(?,?)', p]))
  // Oldindagi 10 kunlik jadval har yo'nalish bo'yicha to'ldiriladi
  const today = Math.floor((Date.now() + TZ) / DAY) * DAY - TZ, now = Date.now()
  const last = Object.fromEntries((await all("SELECT number, max(dep) m FROM flights WHERE origin='TAS' GROUP BY number")).map((r) => [r.number, r.m]))
  const planes = await all('SELECT id,type,label FROM airplanes')
  let id = (await get('SELECT max(id) m FROM flights'))?.m || 0, jobs = [], rows = [], n = 0
  const pack = () => { if (rows.length) jobs.push([`INSERT INTO bookings(ref,flight_id,passenger,seat,price,status,created_at) VALUES ${rows.map(() => '(?,?,?,?,?,?,?)').join(',')}`, rows.flat()]); rows = [] }
  const flush = async () => { pack(); if (jobs.length) await batch(jobs); jobs = [] }
  for (const [to, no, pl, h, price, gate] of ROUTES) {
    const was = last['SP ' + no]
    let day = was ? Math.max(today, Math.floor((was + TZ) / DAY) * DAY - TZ + DAY) : today - DAY
    for (; day <= today + (DAYS - 1) * DAY; day += DAY) {
      const key = Array.isArray(pl) ? pl[Math.round((day + TZ) / DAY) % pl.length] : pl, plane = planes.find((p) => p.id === key || p.label === key)
      if (!plane) continue
      const out = durationMin('TAS', to, plane.type), dep = day + h * 36e5
      for (const [num, o, d, t] of [[no, 'TAS', to, dep], [no + 1, to, 'TAS', dep + (out + 70) * 6e4]]) {
        id++; n++; const load = 0.3 + Math.random() * 0.45, taken = seatsOf(plane.type).filter(() => Math.random() < load)
        jobs.push(['INSERT INTO flights(id,number,origin,dest,dep,dur,gate,airplane_id,price,sold) VALUES(?,?,?,?,?,?,?,?,?,?)', [id, 'SP ' + num, o, d, t, out, gate, plane.id, price, taken.length]])
        for (const s of taken) { rows.push([seedRef(), id, `${FIRST[(Math.random() * 14) | 0]} ${LAST[(Math.random() * 10) | 0]}`, s.id, seatPrice(price, s), t < now ? 'checked_in' : 'booked', now]); if (rows.length === 100) pack() }
        pack(); if (jobs.length > 40) await flush()
      }
    }
  }
  await flush()
  if (Date.now() - t0 > 1000) console.log(`Reyslar jadvali to'ldirildi: ${n} ta reys, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  return n
}
// Muddati o'tgan vaqtinchalik yozuvlar va eski reyslarning sinov yo'lovchilari
export const tidy = ({ batch }) => { const t = Date.now(); return batch([['DELETE FROM sessions WHERE expires<?', [t]], ['DELETE FROM resets WHERE expires<?', [t]], ['DELETE FROM holds WHERE until<?', [t]], ['DELETE FROM tries WHERE until<?', [t]], ['DELETE FROM bookings WHERE user_id IS NULL AND flight_id IN (SELECT id FROM flights WHERE dep<?)', [t - 3 * DAY]]]) }
