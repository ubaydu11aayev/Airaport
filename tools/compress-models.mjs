// public/models/*.glb ni siqadi (meshopt + WebP): node tools/compress-models.mjs [fayl...]
// convert-* va pack-people skriptlaridan keyin bir marta ishga tushiriladi. Siqilgan faylga ikkinchi marta tegmaydi
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, renameSync, statSync } from 'node:fs'
const D = 'public/models/', want = process.argv.slice(2), list = readdirSync(D).filter((f) => f.endsWith('.glb') && (!want.length || want.includes(f))), todo = list.filter((f) => !readFileSync(D + f).includes('EXT_meshopt_compression'))
let a = 0, b = 0
for (const f of todo) {
  const before = statSync(D + f).size
  execFileSync(`npm exec --yes @gltf-transform/cli@4 -- optimize ${D + f} ${D + f}.tmp.glb --compress meshopt --texture-compress webp --texture-size 1024 --join false --flatten false --instance false --palette false --simplify false --prune-attributes false`, { shell: true, stdio: ["ignore", "ignore", "inherit"] })
  renameSync(`${D + f}.tmp.glb`, D + f); const after = statSync(D + f).size; a += before; b += after; console.log(f.padEnd(18), (before / 1e3).toFixed(0).padStart(5), '->', (after / 1e3).toFixed(0).padStart(5), 'KB')
}
console.log('jami', (a / 1e6).toFixed(2), '->', (b / 1e6).toFixed(2), 'MB')
