// Samolyot o'lchamlari (metrda) ishlab chiqaruvchilarning ochiq ma'lumotlariga yaqin.
// Salon sxemasi shu turdagi samolyotlar uchun odatiy joylashuv.
// Kalitlar (a320neo, b737max) bazada saqlangani uchun o'zgarmaydi; name GLB modelning aniq variantiga mos.
// z = burundan masofa, x = o'ngga, y = fyuzelyaj markazidan yuqoriga.
export const AIRCRAFT = {
  a320neo: {
    name: 'Airbus A320-200', maker: 'Airbus', L: 37.57, span: 34.1, height: 11.76, speed: 830, range: 6100,
    rx: 1.975, ry: 2.07, ri: 1.85, floor: -0.68, bin: 0.93, binD: 0.5, ceil: 1.52,
    win: { pitch: 0.533, a: 0.115, b: 0.165, y: 0.33 }, engine: 'CFM56-5B',
    wing: { z: 11.6, y: -1.15, root: 6.9, kink: 3.9, tip: 1.6, sweep: 0.5, dihedral: 0.09, let: 2.4, tipType: 'sharklet' },
    eng: { x: 5.75, z: 11.2, y: -2.15, r: 1.18, len: 4.4 }, doors: [4.9, 30.6], exits: [14.4, 15.3],
    cabins: [
      { cls: 'business', from: 1, to: 3, blocks: ['AC', 'DF'], w: 0.68, aisle: 0.6, pitch: 0.98, z: 6.7 },
      { cls: 'economy', from: 4, to: 26, blocks: ['ABC', 'DEF'], w: 0.5, aisle: 0.52, pitch: 0.79, z: 10.1, exitRows: [10, 11] },
    ],
  },
  a321neo: {
    name: 'Airbus A321-200', maker: 'Airbus', L: 44.51, span: 34.1, height: 11.76, speed: 830, range: 5950,
    rx: 1.975, ry: 2.07, ri: 1.85, floor: -0.68, bin: 0.93, binD: 0.5, ceil: 1.52,
    win: { pitch: 0.533, a: 0.115, b: 0.165, y: 0.33 }, engine: 'CFM56-5B',
    wing: { z: 15.9, y: -1.15, root: 6.9, kink: 3.9, tip: 1.6, sweep: 0.5, dihedral: 0.09, let: 2.4, tipType: 'sharklet' },
    eng: { x: 5.75, z: 15.5, y: -2.15, r: 1.18, len: 4.4 }, doors: [4.9, 37.6], exits: [18.6, 19.5],
    cabins: [
      { cls: 'business', from: 1, to: 4, blocks: ['AC', 'DF'], w: 0.68, aisle: 0.6, pitch: 0.98, z: 6.7 },
      { cls: 'economy', from: 5, to: 34, blocks: ['ABC', 'DEF'], w: 0.5, aisle: 0.52, pitch: 0.79, z: 11.1, exitRows: [15, 16] },
    ],
  },
  b787: {
    name: 'Boeing 787-8 Dreamliner', maker: 'Boeing', L: 56.72, span: 60.12, height: 16.92, speed: 903, range: 13530,
    rx: 2.885, ry: 2.97, ri: 2.745, floor: -0.72, bin: 1.02, binD: 0.62, ceil: 1.95,
    win: { pitch: 0.61, a: 0.14, b: 0.235, y: 0.42 }, engine: 'GEnx-1B',
    wing: { z: 17.2, y: -1.75, root: 11.4, kink: 6.4, tip: 1.1, sweep: 0.68, dihedral: 0.13, let: 0 },
    eng: { x: 9.7, z: 17.4, y: -2.75, r: 1.75, len: 6.2, chevron: true }, doors: [6.2, 16.6, 31.4, 45.6], exits: [],
    cabins: [
      { cls: 'business', from: 1, to: 4, blocks: ['AC', 'DG', 'HK'], w: 0.74, aisle: 0.46, pitch: 1.55, z: 8.6 },
      { cls: 'economy', from: 10, to: 33, blocks: ['ABC', 'DEF', 'HJK'], w: 0.47, aisle: 0.53, pitch: 0.8, z: 17.9, exitRows: [10, 27], gapBefore: { 27: 1.5 } },
    ],
  },
  a350: {
    name: 'Airbus A350-900', maker: 'Airbus', L: 66.8, span: 64.75, height: 17.05, speed: 903, range: 15000, mask: true,
    rx: 2.98, ry: 3.045, ri: 2.805, floor: -0.72, bin: 1.04, binD: 0.62, ceil: 2.0,
    win: { pitch: 0.635, a: 0.135, b: 0.2, y: 0.4 }, engine: 'Rolls-Royce Trent XWB',
    wing: { z: 20.4, y: -1.8, root: 12.4, kink: 7, tip: 1.7, sweep: 0.66, dihedral: 0.11, let: 2.3, tipType: 'curved' },
    eng: { x: 10.4, z: 20.9, y: -2.95, r: 1.88, len: 6.6 }, doors: [6.6, 23.6, 39.2, 54.4], exits: [],
    cabins: [
      { cls: 'business', from: 1, to: 9, blocks: ['A', 'DG', 'K'], w: 0.86, aisle: 0.62, pitch: 1.55, z: 9 },
      { cls: 'economy', from: 20, to: 50, blocks: ['ABC', 'DEF', 'HJK'], w: 0.48, aisle: 0.52, pitch: 0.8, z: 24.9, exitRows: [20, 37], gapBefore: { 37: 1.5 } },
    ],
  },
  b777: {
    name: 'Boeing 777-300ER', maker: 'Boeing', L: 73.86, span: 64.8, height: 18.5, speed: 892, range: 13650,
    rx: 3.1, ry: 3.1, ri: 2.93, floor: -0.74, bin: 1.06, binD: 0.62, ceil: 2.05,
    win: { pitch: 0.533, a: 0.13, b: 0.19, y: 0.4 }, engine: 'GE90-115B',
    wing: { z: 23.6, y: -1.95, root: 13.2, kink: 7.6, tip: 1.5, sweep: 0.64, dihedral: 0.105, let: 0 },
    eng: { x: 9.6, z: 23.2, y: -3.05, r: 1.98, len: 7.2 }, doors: [6.6, 20.6, 38.6, 56.6], exits: [],
    cabins: [
      { cls: 'business', from: 1, to: 7, blocks: ['AC', 'DG', 'HK'], w: 0.76, aisle: 0.5, pitch: 1.55, z: 9 },
      { cls: 'economy', from: 20, to: 55, blocks: ['ABC', 'DEFG', 'HJK'], w: 0.455, aisle: 0.45, pitch: 0.8, z: 22, exitRows: [20, 40], gapBefore: { 40: 1.6 } },
    ],
  },
  b767: {
    name: 'Boeing 767-300ER', maker: 'Boeing', L: 54.94, span: 47.57, height: 15.85, speed: 851, range: 11070,
    rx: 2.515, ry: 2.705, ri: 2.36, floor: -0.74, bin: 0.96, binD: 0.52, ceil: 1.75,
    win: { pitch: 0.56, a: 0.12, b: 0.175, y: 0.36 }, engine: 'CF6-80C2',
    wing: { z: 17.2, y: -1.55, root: 10, kink: 5.8, tip: 2.1, sweep: 0.62, dihedral: 0.1, let: 3.1, tipType: 'sharklet' },
    eng: { x: 7.9, z: 17.1, y: -2.5, r: 1.36, len: 5.6 }, doors: [5.9, 43.6], exits: [22.6],
    cabins: [
      { cls: 'business', from: 1, to: 5, blocks: ['AB', 'D', 'GH'], w: 0.68, aisle: 0.46, pitch: 1.5, z: 8.2 },
      { cls: 'economy', from: 10, to: 37, blocks: ['AB', 'DEF', 'GH'], w: 0.48, aisle: 0.48, pitch: 0.8, z: 17, exitRows: [10, 17], gapBefore: { 17: 0.5 } },
    ],
  },
  b737max: {
    name: 'Boeing 737-800', maker: 'Boeing', L: 39.47, span: 35.79, height: 12.55, speed: 839, range: 5435,
    rx: 1.88, ry: 2.005, ri: 1.765, floor: -0.68, bin: 0.88, binD: 0.46, ceil: 1.45,
    win: { pitch: 0.508, a: 0.125, b: 0.18, y: 0.32 }, engine: 'CFM56-7B',
    wing: { z: 12.7, y: -1.12, root: 7, kink: 4, tip: 1.6, sweep: 0.5, dihedral: 0.1, let: 2.5, tipType: 'split' },
    eng: { x: 4.9, z: 11.4, y: -1.75, r: 1.06, len: 4.1, chevron: true }, doors: [4.6, 32.2], exits: [15.8, 16.7],
    cabins: [
      { cls: 'business', from: 1, to: 4, blocks: ['AC', 'DF'], w: 0.65, aisle: 0.58, pitch: 0.97, z: 6.5 },
      { cls: 'economy', from: 5, to: 29, blocks: ['ABC', 'DEF'], w: 0.475, aisle: 0.5, pitch: 0.77, z: 11, exitRows: [11, 12] },
    ],
  },
  e190: {
    name: 'Embraer E190', maker: 'Embraer', L: 36.24, span: 28.72, height: 10.57, speed: 828, range: 4537,
    rx: 1.505, ry: 1.675, ri: 1.37, floor: -0.72, bin: 0.76, binD: 0.36, ceil: 1.24,
    win: { pitch: 0.5, a: 0.135, b: 0.19, y: 0.24 }, engine: 'CF34-10E',
    wing: { z: 11.6, y: -0.98, root: 6, kink: 3.3, tip: 1.2, sweep: 0.5, dihedral: 0.11, let: 0 },
    eng: { x: 4.6, z: 10.7, y: -1.62, r: 1.02, len: 3.8 }, doors: [4.2, 28.2], exits: [14.6],
    cabins: [
      { cls: 'economy', from: 1, to: 27, blocks: ['AC', 'DF'], w: 0.49, aisle: 0.48, pitch: 0.79, z: 5.9, exitRows: [1, 11] },
    ],
  },
  atr72: {
    name: 'ATR 72-600', maker: 'ATR', L: 27.17, span: 27.05, height: 7.65, speed: 510, range: 1500,
    rx: 1.4325, ry: 1.4325, ri: 1.3, floor: -0.72, bin: 0.72, binD: 0.36, ceil: 1.1,
    win: { pitch: 0.5, a: 0.12, b: 0.17, y: 0.2 }, engine: 'PW127M',
    wing: { z: 10.9, y: 1.5, root: 2.6, kink: 2.5, tip: 1.55, sweep: 0.03, dihedral: 0.02, let: 0, high: true },
    eng: { x: 4.05, z: 8.7, y: 1.2, r: 0.5, len: 4.3, prop: 1.96 }, doors: [4.4, 21.2], exits: [],
    cabins: [
      { cls: 'economy', from: 1, to: 18, blocks: ['AB', 'CD'], w: 0.47, aisle: 0.46, pitch: 0.75, z: 6.9, exitRows: [1] },
    ],
  },
}

const cache = {}
export function seatsOf(type) {
  if (cache[type]) return cache[type]
  const out = []
  for (const c of AIRCRAFT[type].cabins) {
    const total = c.blocks.join('').length * c.w + (c.blocks.length - 1) * c.aisle
    let z = c.z
    for (let row = c.from; row <= c.to; row++) {
      z += c.gapBefore?.[row] || 0
      let x = -total / 2
      c.blocks.forEach((b, bi) => {
        ;[...b].forEach((col, ci) => {
          const window = (bi === 0 && ci === 0) || (bi === c.blocks.length - 1 && ci === b.length - 1)
          const aisle = (ci === 0 && bi > 0) || (ci === b.length - 1 && bi < c.blocks.length - 1)
          out.push({ id: row + col, row, col, cls: c.cls, x: x + c.w / 2, z, w: c.w, window, aisle, exit: !!c.exitRows?.includes(row) })
          x += c.w
        })
        x += c.aisle
      })
      z += c.pitch
    }
  }
  return (cache[type] = out)
}

export const CLASS_UZ = { economy: 'Ekonom', business: 'Biznes' }
export function seatPrice(base, seat) {
  const k = seat.cls === 'business' ? 2.8 : 1 + (seat.exit ? 0.12 : 0) + (seat.window ? 0.05 : 0)
  return Math.round((base * k) / 1000) * 1000
}
