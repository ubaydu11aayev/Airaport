// Bitta interfeys, ikkita baza: TURSO_DATABASE_URL bo'lsa bulutdagi Turso, aks holda kompyuterdagi SQLite fayl
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const URL_ = process.env.TURSO_DATABASE_URL
export const CLOUD = !!URL_
let impl
if (CLOUD) {
  const { createClient } = await import('@libsql/client/web')
  const c = createClient({ url: URL_, authToken: process.env.TURSO_AUTH_TOKEN, intMode: 'number' })
  const plain = (r) => r.rows.map((x) => Object.fromEntries(r.columns.map((k, i) => [k, x[i]])))
  const fix = (r) => ({ rows: plain(r), changes: r.rowsAffected })
  impl = { exec: async (sql, args) => fix(await c.execute({ sql, args })), batch: async (l) => (await c.batch(l.map(([sql, args = []]) => ({ sql, args })), 'write')).map(fix) }
} else {
  const { DatabaseSync } = await import('node:sqlite')
  const dir = fileURLToPath(new URL('../data/', import.meta.url))
  if (!process.env.DB_FILE) mkdirSync(dir, { recursive: true })
  const d = new DatabaseSync(process.env.DB_FILE || dir + 'airaport.db')
  d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA synchronous=NORMAL')
  const one = (sql, args = []) => { const s = d.prepare(sql); if (/^\s*(SELECT|PRAGMA)|RETURNING/i.test(sql)) { const rows = s.all(...args); return { rows, changes: rows.length } } return { rows: [], changes: Number(s.run(...args).changes) } }
  impl = { exec: async (sql, args) => one(sql, args), batch: async (l) => { d.exec('BEGIN IMMEDIATE'); try { const r = l.map(([s, a]) => one(s, a)); d.exec('COMMIT'); return r } catch (e) { d.exec('ROLLBACK'); throw e } } }
}
export const all = async (sql, ...args) => (await impl.exec(sql, args)).rows
export const get = async (sql, ...args) => (await impl.exec(sql, args)).rows[0]
export const run = async (sql, ...args) => (await impl.exec(sql, args)).changes
export const batch = (list) => impl.batch(list) // hammasi yoki hech biri

export async function schema() {
  await batch([
    `CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      pass_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'passenger' CHECK(role IN('passenger','staff','admin')), created_at INTEGER NOT NULL)`,
    'CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS resets(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS airplanes(id INTEGER PRIMARY KEY, type TEXT NOT NULL, label TEXT NOT NULL UNIQUE)',
    `CREATE TABLE IF NOT EXISTS flights(id INTEGER PRIMARY KEY, number TEXT NOT NULL, origin TEXT NOT NULL, dest TEXT NOT NULL,
      dep INTEGER NOT NULL, dur INTEGER NOT NULL, gate TEXT NOT NULL, airplane_id INTEGER NOT NULL REFERENCES airplanes(id),
      price INTEGER NOT NULL, delay INTEGER NOT NULL DEFAULT 0, override TEXT CHECK(override IN('boarding','cancelled')), sold INTEGER NOT NULL DEFAULT 0)`,
    'CREATE INDEX IF NOT EXISTS flights_dep ON flights(dep)',
    'CREATE INDEX IF NOT EXISTS flights_number ON flights(number, dep)',
    `CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, flight_id INTEGER NOT NULL REFERENCES flights(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id), passenger TEXT NOT NULL, seat TEXT NOT NULL, price INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'booked' CHECK(status IN('booked','checked_in','cancelled')), created_at INTEGER NOT NULL)`,
    "CREATE UNIQUE INDEX IF NOT EXISTS one_seat ON bookings(flight_id, seat) WHERE status<>'cancelled'",
    'CREATE INDEX IF NOT EXISTS bookings_user ON bookings(user_id)',
    'CREATE TABLE IF NOT EXISTS holds(flight_id INTEGER NOT NULL, seat TEXT NOT NULL, user_id INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY(flight_id, seat))',
    'CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)',
  ].map((s) => [s]))
  // eski mahalliy bazaga sotilgan joylar hisoblagichini qo'shish
  if (!(await all('PRAGMA table_info(flights)')).some((c) => c.name === 'sold')) await batch([['ALTER TABLE flights ADD COLUMN sold INTEGER NOT NULL DEFAULT 0'], ["UPDATE flights SET sold=(SELECT count(*) FROM bookings b WHERE b.flight_id=flights.id AND b.status<>'cancelled')"]])
}
