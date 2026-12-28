// Turso bazasini tayyorlaydi: node --env-file=.env.local tools/cloud-setup.mjs
// Admin va xodim uchun tasodifiy parol yaratib, faqat .env.local ga yozadi (u GitHub'ga yuklanmaydi)
import { randomBytes } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import * as db from '../server/db.js'
import { seed } from '../server/seed.js'
if (!db.CLOUD) throw new Error('TURSO_DATABASE_URL topilmadi')
await db.schema()
const pass = () => randomBytes(12).toString('base64url'), people = [['Admin', 'admin@skyport.test', pass(), 'admin'], ['Xodim', 'xodim@skyport.test', pass(), 'staff']]
if (await db.get('SELECT 1 x FROM users')) console.log('Foydalanuvchilar bor, yangi parol yaratilmadi')
else { appendFileSync('.env.local', '\n# Saytga kirish\n' + people.map(([, e, p]) => '# ' + e + '  ' + p).join('\n') + '\n'); console.log('Admin va xodim parollari .env.local ga yozildi') }
await seed(db, people)
console.log(await db.get('SELECT (SELECT count(*) FROM flights) reyslar, (SELECT count(*) FROM bookings) chiptalar, (SELECT count(*) FROM users) hisoblar'))
