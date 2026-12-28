import express from 'express'
import bcrypt from 'bcryptjs'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import * as db from './db.js'
import { newRef, durationMin, seed, tidy } from './seed.js'
import { AIRCRAFT, seatsOf, seatPrice } from '../shared/aircraft.js'
import { AIRPORTS, distance } from '../shared/airports.js'

const { all, get, run, batch } = db, VERCEL = !!process.env.VERCEL, PORT = Number(process.env.PORT) || 4000
const HOLD_MS = 5 * 6e4, WEEK = 7 * 864e5
export const app = express()
if (VERCEL) app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(express.json({ limit: '20kb' }))

const sha = (s) => createHash('sha256').update(s).digest('hex')
class Fail extends Error { constructor(code, msg) { super(msg); this.code = code } }
const need = (ok, msg, code = 400) => { if (!ok) throw new Fail(code, msg) }
const str = (v, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/* ---------- Sessiya ---------- */
const COOKIE = 'skyport_sid'
const readCookie = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1)
const cookieOpt = { httpOnly: true, sameSite: 'strict', secure: VERCEL || process.env.HTTPS === '1', path: '/' }
app.use('/api', async (req, _res, next) => { const t = readCookie(req); req.user = (t && (await get('SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires>?', sha(t), Date.now()))) || null; next() })
async function signIn(res, user) {
  const t = randomBytes(32).toString('base64url')
  await run('INSERT INTO sessions VALUES(?,?,?)', sha(t), user.id, Date.now() + WEEK)
  res.cookie(COOKIE, t, { ...cookieOpt, maxAge: WEEK })
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })
}
const auth = (...roles) => (req, _res, next) => {
  need(req.user, 'Avval tizimga kiring', 401)
  need(!roles.length || roles.includes(req.user.role), 'Bu amal uchun ruxsatingiz yo‘q', 403)
  next()
}
const limit = (max) => async (req, _res, next) => {
  const now = Date.now(), until = now + 15 * 6e4
  const r = await get('INSERT INTO tries VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<? THEN 1 ELSE n+1 END, until=CASE WHEN until<? THEN ? ELSE until END RETURNING n', sha(req.path + req.ip), until, now, now, until)
  need(r.n <= max, 'Urinishlar ko‘payib ketdi. 15 daqiqadan keyin qayta urinib ko‘ring', 429)
  next()
}
const checkPass = (p) => need(typeof p === 'string' && p.length >= 8 && Buffer.byteLength(p) <= 72, 'Parol 8 dan 72 tagacha belgidan iborat bo‘lsin')
const DUMMY = bcrypt.hashSync('dummy', 11)

app.get('/api/auth/me', (req, res) => res.json({ user: req.user }))
app.post('/api/auth/register', limit(20), async (req, res) => {
  const name = str(req.body?.name, 80), email = str(req.body?.email, 160).toLowerCase()
  need(name.length >= 3, 'Ism va familiyangizni yozing')
  need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Email manzili noto‘g‘ri')
  checkPass(req.body.password)
  const hash = await bcrypt.hash(req.body.password, 11)
  need(!(await get('SELECT 1 x FROM users WHERE email=?', email)), 'Bu email allaqachon ro‘yxatdan o‘tgan', 409)
  const { id } = await get('INSERT INTO users(name,email,pass_hash,created_at) VALUES(?,?,?,?) RETURNING id', name, email, hash, Date.now())
  await signIn(res, { id, name, email, role: 'passenger' })
})
app.post('/api/auth/login', limit(20), async (req, res) => {
  const u = await get('SELECT * FROM users WHERE email=?', str(req.body?.email, 160))
  const ok = await bcrypt.compare(String(req.body?.password ?? ''), u?.pass_hash || DUMMY)
  need(u && ok, 'Email yoki parol noto‘g‘ri', 401)
  await signIn(res, u)
})
app.post('/api/auth/logout', async (req, res) => {
  const t = readCookie(req)
  if (t) await run('DELETE FROM sessions WHERE token_hash=?', sha(t))
  res.clearCookie(COOKIE, cookieOpt).json({ ok: true })
})
app.post('/api/auth/forgot', limit(8), async (req, res) => {
  const u = await get('SELECT id FROM users WHERE email=?', str(req.body?.email, 160))
  if (u) {
    const t = randomBytes(32).toString('base64url')
    await run('INSERT INTO resets VALUES(?,?,?)', sha(t), u.id, Date.now() + 30 * 6e4)
    // Email xizmati ulanmagan: havola server terminaliga yoziladi
    console.log(`\nParolni tiklash havolasi (30 daqiqa): ${process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:' + PORT}/reset#${t}\n`)
  }
  res.json({ ok: true })
})
app.post('/api/auth/reset', limit(20), async (req, res) => {
  checkPass(req.body?.password)
  const hash = await bcrypt.hash(req.body.password, 11)
  const r = await get('DELETE FROM resets WHERE token_hash=? AND expires>? RETURNING user_id', sha(str(req.body.token)), Date.now())
  need(r, 'Havola eskirgan. Yangisini so‘rang')
  await batch([['UPDATE users SET pass_hash=? WHERE id=?', [hash, r.user_id]], ['DELETE FROM sessions WHERE user_id=?', [r.user_id]]])
  res.json({ ok: true })
})

/* ---------- Jonli yangilanish (SSE) va joyni vaqtincha band qilish ---------- */
const clients = new Set()
const publish = (event, flight) => { for (const c of clients) if (event === 'board' || c.flight === flight) c.res.write(`event: ${event}\ndata: ${flight || 0}\n\n`) }
app.get('/api/stream', (req, res) => {
  need(!VERCEL, 'Bu yerda jonli oqim o‘rniga davriy so‘rov ishlaydi', 404)
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' }).flushHeaders()
  const c = { res, flight: Number(req.query.flight) || 0 }
  clients.add(c); res.write('retry: 3000\n\n')
  req.on('close', () => clients.delete(c))
})
if (!VERCEL) setInterval(async () => {
  for (const r of await all('DELETE FROM holds WHERE until<? RETURNING flight_id', Date.now())) publish('seats', r.flight_id)
  for (const c of clients) c.res.write(': ping\n\n')
}, 10000).unref()

/* ---------- Reyslar ---------- */
const F = 'SELECT f.*, a.type, a.label plane FROM flights f JOIN airplanes a ON a.id=f.airplane_id '
function view(f) {
  const now = Date.now(), est = f.dep + f.delay * 6e4, arr = est + f.dur * 6e4
  const status = f.override === 'cancelled' ? 'cancelled' : now >= arr ? 'landed' : now >= est ? 'departed' : now >= est - 15 * 6e4 ? 'closed'
    : f.override === 'boarding' || now >= est - 45 * 6e4 ? 'boarding' : f.delay ? 'delayed' : 'ontime'
  return { ...f, est, arr, status, seats: seatsOf(f.type).length, km: distance(f.origin, f.dest), bookable: status === 'ontime' || status === 'delayed' }
}
const flight = async (id) => { const f = await get(F + 'WHERE f.id=?', Number(id) || 0); need(f, 'Reys topilmadi', 404); return view(f) }
const localDate = (ms, code) => new Intl.DateTimeFormat('en-CA', { timeZone: AIRPORTS[code].tz }).format(ms)

app.get('/api/board', async (req, res) => {
  const col = req.query.dir === 'arr' ? 'dest' : 'origin', now = Date.now()
  const rows = (await all(F + `WHERE f.${col}='TAS' AND f.dep>? AND f.dep<? ORDER BY f.dep`, now - 16 * 36e5, now + 36 * 36e5)).map(view)
  const t = (f) => (col === 'dest' ? f.arr : f.est)
  res.json(rows.filter((f) => t(f) > now - 40 * 6e4).sort((a, b) => t(a) - t(b)).slice(0, 18))
})
app.get('/api/search', async (req, res) => {
  const { from, to, date } = req.query
  need(AIRPORTS[from] && AIRPORTS[to] && from !== to, 'Yo‘nalishni tanlang')
  const list = (await all(F + 'WHERE f.origin=? AND f.dest=? AND f.dep>? ORDER BY f.dep', from, to, Date.now() - 864e5)).map(view).filter((f) => f.bookable)
  res.json({ flights: list.filter((f) => localDate(f.dep, from) === date), dates: [...new Set(list.map((f) => localDate(f.dep, from)))] })
})
app.get('/api/flights/:id', async (req, res) => res.json(await flight(req.params.id)))
app.get('/api/flights/:id/seats', async (req, res) => {
  const id = Number(req.params.id) || 0, now = Date.now(), out = {}
  const [b, h] = await Promise.all([all("SELECT seat,user_id FROM bookings WHERE flight_id=? AND status<>'cancelled'", id), all('SELECT seat,user_id,until FROM holds WHERE flight_id=? AND until>?', id, now)])
  for (const r of b) out[r.seat] = req.user && r.user_id === req.user.id ? 'own' : 'taken'
  let until = null
  for (const r of h) if (!out[r.seat]) { const mine = r.user_id === req.user?.id; out[r.seat] = mine ? 'mine' : 'held'; if (mine) until = r.until }
  res.json({ seats: out, until, now })
})
async function openSeat(f, seatId) {
  need(f.bookable, 'Bu reysga bron yopilgan', 409)
  const s = seatsOf(f.type).find((x) => x.id === seatId)
  need(s, 'Bunday o‘rindiq yo‘q')
  need(!(await get("SELECT 1 x FROM bookings WHERE flight_id=? AND seat=? AND status<>'cancelled'", f.id, s.id)), 'Bu joy band', 409)
  return s
}
app.post('/api/flights/:id/hold', auth(), async (req, res) => {
  const f = await flight(req.params.id), s = await openSeat(f, req.body?.seat), now = Date.now(), until = now + HOLD_MS
  // bitta so'rovda: joy bo'sh, muddati o'tgan yoki o'zimizniki bo'lsagina egallanadi
  const got = await run('INSERT INTO holds VALUES(?,?,?,?) ON CONFLICT(flight_id,seat) DO UPDATE SET user_id=excluded.user_id, until=excluded.until WHERE holds.until<? OR holds.user_id=excluded.user_id', f.id, s.id, req.user.id, until, now)
  need(got, 'Bu joyni hozir boshqa yo‘lovchi tanladi', 409)
  await run('DELETE FROM holds WHERE flight_id=? AND user_id=? AND seat<>?', f.id, req.user.id, s.id); publish('seats', f.id)
  res.json({ until })
})
app.delete('/api/flights/:id/hold', auth(), async (req, res) => {
  const id = Number(req.params.id) || 0
  if (await run('DELETE FROM holds WHERE flight_id=? AND user_id=?', id, req.user.id)) publish('seats', id)
  res.json({ ok: true })
})

/* ---------- Bronlar ---------- */
app.post('/api/bookings', auth(), async (req, res) => {
  const f = await flight(req.body?.flightId), s = await openSeat(f, req.body.seat), passenger = str(req.body.passenger, 80)
  need(passenger.length >= 3, 'Yo‘lovchining ism-familiyasini yozing')
  need(await get('SELECT 1 x FROM holds WHERE flight_id=? AND seat=? AND user_id=? AND until>?', f.id, s.id, req.user.id, Date.now()), 'Joyni ushlab turish vaqti tugadi. Uni qayta tanlang', 409)
  const ref = newRef()
  await batch([['INSERT INTO bookings(ref,flight_id,user_id,passenger,seat,price,created_at) VALUES(?,?,?,?,?,?,?)', [ref, f.id, req.user.id, passenger, s.id, seatPrice(f.price, s), Date.now()]], ['UPDATE flights SET sold=sold+1 WHERE id=?', [f.id]], ['DELETE FROM holds WHERE flight_id=? AND seat=?', [f.id, s.id]]])
  publish('seats', f.id); res.status(201).json({ ref })
})
app.get('/api/bookings', auth(), async (req, res) => {
  const list = await all('SELECT id,ref,flight_id,passenger,seat,price,status FROM bookings WHERE user_id=? ORDER BY id DESC', req.user.id), ids = [...new Set(list.map((b) => b.flight_id))]
  const fl = ids.length ? Object.fromEntries((await all(F + `WHERE f.id IN (${ids.map(() => '?').join()})`, ...ids)).map((f) => [f.id, view(f)])) : {}
  res.json(list.map((b) => ({ ...b, flight: fl[b.flight_id] })))
})
app.delete('/api/bookings/:id', auth(), async (req, res) => {
  const b = await get('SELECT * FROM bookings WHERE id=? AND user_id=?', Number(req.params.id) || 0, req.user.id)
  need(b, 'Chipta topilmadi', 404)
  const f = await flight(b.flight_id), no = 'Bu chiptani endi bekor qilib bo‘lmaydi'
  need(b.status === 'booked' && (f.bookable || f.status === 'cancelled'), no, 409)
  need(await run("UPDATE bookings SET status='cancelled' WHERE id=? AND status='booked'", b.id), no, 409)
  await run('UPDATE flights SET sold=sold-1 WHERE id=?', f.id); publish('seats', f.id)
  res.json({ ok: true })
})

/* ---------- Xodim ---------- */
const staff = auth('staff', 'admin'), admin = auth('admin')
app.get('/api/staff/flights', staff, async (_req, res) => res.json((await all(F + 'WHERE f.dep>? AND f.dep<? ORDER BY f.dep', Date.now() - 6 * 36e5, Date.now() + 24 * 36e5)).map(view)))
app.get('/api/staff/flights/:id/passengers', staff, async (req, res) => res.json((await all("SELECT id,ref,passenger,seat,status FROM bookings WHERE flight_id=? AND status<>'cancelled' ORDER BY CAST(seat AS INTEGER),seat", Number(req.params.id) || 0))))
app.patch('/api/staff/flights/:id', staff, async (req, res) => {
  const f = await flight(req.params.id), gate = str(req.body?.gate, 4).toUpperCase(), delay = Number(req.body?.delay), override = req.body?.override || null
  need(/^[A-Z]\d{1,2}$/.test(gate), 'Eshik A1 ko‘rinishida bo‘lsin')
  need(Number.isInteger(delay) && delay >= 0 && delay <= 1440, 'Kechikish 0 dan 1440 daqiqagacha bo‘lsin')
  need([null, 'boarding', 'cancelled'].includes(override), 'Holat noto‘g‘ri')
  await run('UPDATE flights SET gate=?,delay=?,override=? WHERE id=?', gate, delay, override, f.id)
  publish('board'); res.json(await flight(f.id))
})
app.post('/api/staff/checkin', staff, async (req, res) => {
  const b = (await get('SELECT * FROM bookings WHERE ref=?', str(req.body?.ref, 12).toUpperCase()))
  need(b, 'Bunday bron kodi yo‘q', 404)
  need(b.status !== 'cancelled', 'Bu chipta bekor qilingan', 409)
  need(b.status === 'booked', `${b.passenger} allaqachon ro‘yxatdan o‘tgan`, 409)
  need(['ontime', 'delayed', 'boarding'].includes((await flight(b.flight_id)).status), 'Bu reysga ro‘yxatdan o‘tish yopilgan', 409)
  await run("UPDATE bookings SET status='checked_in' WHERE id=?", b.id)
  res.json({ passenger: b.passenger, seat: b.seat, flight_id: b.flight_id })
})

/* ---------- Admin ---------- */
app.get('/api/admin/stats', admin, async (_req, res) => {
  const now = Date.now(), n = async (s, ...a) => (await get(s, ...a)).n || 0
  const next = (await all(F + 'WHERE f.dep>? AND f.dep<?', now, now + 7 * 864e5)).map(view)
  const by = {}
  for (const f of next) { const c = f.origin === 'TAS' ? f.dest : f.origin; const r = (by[c] ||= { code: c, sold: 0, seats: 0 }); r.sold += f.sold; r.seats += f.seats }
  res.json({
    flights: next.length, sold: next.reduce((a, f) => a + f.sold, 0), seats: next.reduce((a, f) => a + f.seats, 0), users: await n('SELECT count(*) n FROM users'),
    revenue: await n("SELECT sum(b.price) n FROM bookings b JOIN flights f ON f.id=b.flight_id WHERE b.status<>'cancelled' AND f.dep>? AND f.dep<?", now, now + 7 * 864e5),
    routes: Object.values(by).sort((a, b) => b.sold / b.seats - a.sold / a.seats),
  })
})
app.get('/api/admin/airplanes', admin, async (_req, res) => res.json((await all('SELECT a.*, (SELECT count(*) FROM flights f WHERE f.airplane_id=a.id) flights FROM airplanes a ORDER BY a.type,a.label'))))
app.post('/api/admin/airplanes', admin, async (req, res) => {
  const label = str(req.body?.label, 20)
  need(Object.hasOwn(AIRCRAFT, req.body?.type) && label, 'Model va nomini kiriting')
  need(!(await get('SELECT 1 FROM airplanes WHERE label=?', label)), 'Bunday nomli samolyot bor', 409)
  await run('INSERT INTO airplanes(type,label) VALUES(?,?)', req.body.type, label); res.status(201).json({ ok: true })
})
app.delete('/api/admin/airplanes/:id', admin, async (req, res) => {
  const id = Number(req.params.id) || 0
  need(!(await get('SELECT 1 FROM flights WHERE airplane_id=?', id)), 'Bu samolyotga reyslar biriktirilgan', 409)
  await run('DELETE FROM airplanes WHERE id=?', id); res.json({ ok: true })
})
app.get('/api/admin/flights', admin, async (_req, res) => res.json((await all(F + 'WHERE f.dep>? ORDER BY f.dep', Date.now())).map(view)))
async function flightBody(b, old) {
  const number = str(b?.number, 10).toUpperCase(), gate = str(b?.gate, 4).toUpperCase(), dep = Number(b?.dep), price = Number(b?.price)
  need(/^[A-Z0-9]{2} \d{1,4}$/.test(number), 'Reys raqami SP 401 ko‘rinishida bo‘lsin')
  need(Object.hasOwn(AIRPORTS, b.origin) && Object.hasOwn(AIRPORTS, b.dest) && b.origin !== b.dest, 'Yo‘nalishni to‘g‘ri tanlang')
  need(Number.isFinite(dep) && dep > Date.now(), 'Uchish vaqti kelajakda bo‘lsin')
  need(/^[A-Z]\d{1,2}$/.test(gate), 'Eshik A1 ko‘rinishida bo‘lsin')
  need(Number.isInteger(price) && price > 0 && price < 1e9, 'Narxni kiriting')
  const plane = (await get('SELECT * FROM airplanes WHERE id=?', Number(b.airplane_id) || 0))
  need(plane, 'Samolyotni tanlang')
  need(distance(b.origin, b.dest) <= AIRCRAFT[plane.type].range, `${AIRCRAFT[plane.type].name} bu masofaga ucha olmaydi`)
  need(!old || !old.sold || old.type === plane.type, 'Chipta sotilgan reysda samolyot modelini almashtirib bo‘lmaydi', 409)
  return [number, b.origin, b.dest, dep, durationMin(b.origin, b.dest, plane.type), gate, plane.id, price]
}
app.post('/api/admin/flights', admin, async (req, res) => {
  await run('INSERT INTO flights(number,origin,dest,dep,dur,gate,airplane_id,price) VALUES(?,?,?,?,?,?,?,?)', ...await flightBody(req.body)); publish('board'); res.status(201).json({ ok: true })
})
app.put('/api/admin/flights/:id', admin, async (req, res) => {
  const f = await flight(req.params.id)
  await run('UPDATE flights SET number=?,origin=?,dest=?,dep=?,dur=?,gate=?,airplane_id=?,price=? WHERE id=?', ...await flightBody(req.body, f), f.id); publish('board'); res.json({ ok: true })
})
app.delete('/api/admin/flights/:id', admin, async (req, res) => {
  const f = await flight(req.params.id)
  need(!f.sold, 'Chipta sotilgan reysni o‘chirib bo‘lmaydi. Uni xodim panelida bekor qiling', 409)
  await run('DELETE FROM flights WHERE id=?', f.id); publish('board'); res.json({ ok: true })
})
app.get('/api/admin/users', admin, async (_req, res) => res.json((await all("SELECT u.id,u.name,u.email,u.role,(SELECT count(*) FROM bookings b WHERE b.user_id=u.id AND b.status<>'cancelled') tickets FROM users u ORDER BY u.id"))))
app.patch('/api/admin/users/:id', admin, async (req, res) => {
  need(['passenger', 'staff', 'admin'].includes(req.body?.role), 'Rol noto‘g‘ri')
  need(Number(req.params.id) !== req.user.id, 'O‘z rolingizni o‘zgartira olmaysiz', 409)
  await run('UPDATE users SET role=? WHERE id=?', req.body.role, Number(req.params.id) || 0); res.json({ ok: true })
})

/* ---------- Kunlik vazifa (Vercel Cron): jadvalni davom ettirish va tozalash ---------- */
app.get('/api/cron', async (req, res) => {
  const want = Buffer.from('Bearer ' + (process.env.CRON_SECRET || '')), got = Buffer.from(req.headers.authorization || '')
  need(process.env.CRON_SECRET && want.length === got.length && timingSafeEqual(want, got), 'Ruxsat yo‘q', 401)
  await tidy(db); res.json({ flights: await seed(db, []) })
})

app.use('/api', (_req, _res, next) => next(new Fail(404, 'Topilmadi')))
app.use('/api', (e, _req, res, _next) => {
  const code = e instanceof Fail ? e.code : e.status || (String(e.message).includes('UNIQUE') ? 409 : 500)
  if (code === 500) console.error(e)
  res.status(code).json({ error: e instanceof Fail ? e.message : code === 409 ? 'Bu joy hozirgina band qilindi' : 'Serverda xatolik yuz berdi' })
})

