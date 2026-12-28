// O'zbekiston bayrog'i: ko'k, oq, yashil yo'llar, qizil hoshiyalar, yarim oy va 12 yulduz
export const FLAG = { blue: '#0099b5', red: '#ce1126', white: '#ffffff', green: '#1eb53a' }

export function emblem(g, x, y, h) {
  // h: ko'k yo'l balandligi; x: yarim oy markazi, y: yo'l o'rtasi
  const r = h * 0.34
  g.save(); g.fillStyle = '#fff'; g.beginPath()
  g.arc(x, y, r, Math.PI * 0.2, Math.PI * 1.8); g.arc(x + r * 0.42, y, r * 0.84, Math.PI * 1.735, Math.PI * 0.265, true); g.closePath(); g.fill()
  const s = h * 0.27, sr = h * 0.095
  ;[3, 4, 5].forEach((n, row) => { for (let i = 0; i < n; i++) star(g, x + r * 1.75 + (4 - i) * s, y + (row - 1) * s, sr) })
  g.restore()
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k) } g.closePath(); g.fill() }

export function drawFlag(g, x, y, w, h) {
  const b = h * 0.32, t = h * 0.02
  g.fillStyle = FLAG.blue; g.fillRect(x, y, w, b)
  g.fillStyle = FLAG.white; g.fillRect(x, y + b, w, h - 2 * b)
  g.fillStyle = FLAG.green; g.fillRect(x, y + h - b, w, b)
  g.fillStyle = FLAG.red; g.fillRect(x, y + b, w, t); g.fillRect(x, y + h - b - t, w, t)
  emblem(g, x + b * 0.62, y + b / 2, b)
}
