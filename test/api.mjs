// Alohida vaqtinchalik baza va portda API ni tekshiradi: node test/api.mjs
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEMO_USERS } from '../server/seed.js'
import { seatsOf } from '../shared/aircraft.js'

const dir = mkdtempSync(join(tmpdir(), 'skyport-')), port = 4010, base = `http://localhost:${port}/api`
let log = ''
const srv = spawn(process.execPath, [fileURLToPath(new URL('../server/index.js', import.meta.url)), '--prod'], { env: { ...process.env, PORT: port, SEED_DAYS: 3, DB_FILE: join(dir, 't.db') } })
srv.stdout.on('data', (d) => (log += d)); srv.stderr.on('data', (d) => (log += d))
let bad = 0
const ok = (name, c, x = '') => { console.log(c ? 'ok  ' : 'XATO', name, c ? '' : x); if (!c) bad++ }
const client = () => { let ck = ''; return async (p, m = 'GET', b) => { const r = await fetch(base + p, { method: m, headers: { cookie: ck, ...(b && { 'content-type': 'application/json' }) }, body: b && JSON.stringify(b) }); const s = r.headers.get('set-cookie'); if (s) ck = s.split(';')[0]; return { s: r.status, d: await r.json().catch(() => null), h: s } } }
try {
  for (let i = 0; !log.includes('tayyor') && i < 450; i++) await new Promise((r) => setTimeout(r, 100))
  if (!log.includes('tayyor')) throw new Error('server 45 soniyada ishga tushmadi')
  const [a, b, st, ad, anon] = Array.from({ length: 5 }, client)
  ok('noto‘g‘ri parol 401', (await anon('/auth/login', 'POST', { email: 'admin@skyport.test', password: 'x' })).s === 401)
  ok('qisqa parol rad', (await a('/auth/register', 'POST', { name: 'Test A', email: 'a@a.test', password: '123' })).s === 400)
  const reg = await a('/auth/register', 'POST', { name: 'Test A', email: 'a@a.test', password: 'Sinov-12345', role: 'admin' })
  ok('ro‘yxatdan o‘tish, rol yo‘lovchi', reg.s === 200 && reg.d.user.role === 'passenger' && /HttpOnly/i.test(reg.h), JSON.stringify(reg))
  ok('takror email 409', (await b('/auth/register', 'POST', { name: 'Test', email: 'A@A.test', password: 'Sinov-12345' })).s === 409)
  await b('/auth/register', 'POST', { name: 'Test B', email: 'b@b.test', password: 'Sinov-12345' })
  ok('demo loginlar', (await st('/auth/login', 'POST', { email: DEMO_USERS[1][1], password: DEMO_USERS[1][2] })).d.user?.role === 'staff' && (await ad('/auth/login', 'POST', { email: DEMO_USERS[0][1], password: DEMO_USERS[0][2] })).d.user?.role === 'admin')
  ok('rollar himoyasi', (await a('/admin/stats')).s === 403 && (await a('/staff/flights')).s === 403 && (await st('/admin/users')).s === 403 && (await anon('/bookings')).s === 401)
  const dates = (await anon('/search?from=TAS&to=IST&date=2000-01-01')).d.dates, fl = (await anon(`/search?from=TAS&to=IST&date=${dates[1]}`)).d.flights[0]
  ok('qidiruv', !!fl && fl.type === 'a321neo')
  const seats = (await anon(`/flights/${fl.id}/seats`)).d.seats, free = seatsOf(fl.type).filter((s) => !seats[s.id]).map((s) => s.id), H = `/flights/${fl.id}/hold`
  const ev = new AbortController(), es = await fetch(`${base}/stream?flight=${fl.id}`, { signal: ev.signal }), rd = es.body.getReader(); await rd.read()
  ok('band joy rad', (await a(H, 'POST', { seat: Object.keys(seats)[0] })).s === 409)
  ok('ushlamasdan bron rad', (await a('/bookings', 'POST', { flightId: fl.id, seat: free[0], passenger: 'Test A' })).s === 409)
  ok('joy ushlash', (await a(H, 'POST', { seat: free[0] })).s === 200)
  ok('jonli xabar keldi', new TextDecoder().decode((await rd.read()).value).includes('event: seats')); ev.abort()
  ok('boshqasi ololmaydi', (await b(H, 'POST', { seat: free[0] })).s === 409 && (await b(`/flights/${fl.id}/seats`)).d.seats[free[0]] === 'held')
  const bk = await a('/bookings', 'POST', { flightId: fl.id, seat: free[0], passenger: 'Test A' })
  ok('bron', bk.s === 201 && (await a('/bookings')).d[0].seat === free[0])
  ok('check-in, takrori rad', (await st('/staff/checkin', 'POST', { ref: bk.d.ref })).s === 200 && (await st('/staff/checkin', 'POST', { ref: bk.d.ref })).s === 409)
  const mine = (await a('/bookings')).d[0].id
  ok('check-indan keyin bekor bo‘lmaydi, begona ham', (await a('/bookings/' + mine, 'DELETE')).s === 409 && (await b('/bookings/' + mine, 'DELETE')).s === 404)
  await b(H, 'POST', { seat: free[1] }); await b('/bookings', 'POST', { flightId: fl.id, seat: free[1], passenger: 'Test B' })
  const bid = (await b('/bookings')).d[0].id
  ok('bekor qilish joyni bo‘shatadi', (await b('/bookings/' + bid, 'DELETE')).s === 200 && !(await b(`/flights/${fl.id}/seats`)).d.seats[free[1]])
  ok('kechikish', (await st('/staff/flights/' + fl.id, 'PATCH', { gate: 'C3', delay: 30, override: '' })).d.status === 'delayed')
  const nf = { number: 'SP 901', origin: 'TAS', dest: 'SKD', dep: Date.now() + 9e7, gate: 'A5', airplane_id: 1, price: 500000 }
  ok('reys qo‘shish', (await ad('/admin/flights', 'POST', nf)).s === 201)
  ok('masofa cheklovi (ATR > JFK)', (await ad('/admin/flights', 'POST', { ...nf, dest: 'JFK' })).s === 400)
  const added = (await ad('/admin/flights')).d.find((f) => f.number === 'SP 901')
  ok('reys tahriri va o‘chirish', (await ad('/admin/flights/' + added.id, 'PUT', { ...nf, gate: 'A6' })).s === 200 && (await ad('/admin/flights/' + added.id, 'DELETE')).s === 200)
  ok('sotilgan reys o‘chmaydi', (await ad('/admin/flights/' + fl.id, 'DELETE')).s === 409)
  await anon('/auth/forgot', 'POST', { email: 'a@a.test' }); await new Promise((r) => setTimeout(r, 100))
  const tok = log.match(/reset#(\S+)/)?.[1]
  ok('parol tiklash, sessiya yopiladi', (await anon('/auth/reset', 'POST', { token: tok, password: 'Yangi-12345' })).s === 200 && (await a('/bookings')).s === 401 && (await anon('/auth/reset', 'POST', { token: tok, password: 'Yangi-12345' })).s === 400)
  ok('yangi parol bilan kirish', (await a('/auth/login', 'POST', { email: 'a@a.test', password: 'Yangi-12345' })).s === 200)
  ok('chiqish', (await a('/auth/logout', 'POST')).s === 200 && (await a('/bookings')).s === 401)
} catch (e) { bad++; console.error(e, log) }
srv.kill(); await new Promise((r) => srv.once('exit', r)); rmSync(dir, { recursive: true, force: true })
console.log(bad ? `${bad} ta xato` : 'Hammasi o‘tdi'); process.exit(bad ? 1 : 0)
