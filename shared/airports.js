export const AIRPORTS = {
  TAS: { city: 'Toshkent', name: 'Islom Karimov nomidagi aeroport', lat: 41.258, lon: 69.281, tz: 'Asia/Tashkent' },
  SKD: { city: 'Samarqand', name: 'Samarqand', lat: 39.701, lon: 66.984, tz: 'Asia/Samarkand' },
  BHK: { city: 'Buxoro', name: 'Buxoro', lat: 39.775, lon: 64.483, tz: 'Asia/Samarkand' },
  UGC: { city: 'Urganch', name: 'Urganch', lat: 41.584, lon: 60.642, tz: 'Asia/Samarkand' },
  NCU: { city: 'Nukus', name: 'Nukus', lat: 42.488, lon: 59.623, tz: 'Asia/Samarkand' },
  FEG: { city: 'Farg‘ona', name: 'Farg‘ona', lat: 40.359, lon: 71.745, tz: 'Asia/Tashkent' },
  TMJ: { city: 'Termiz', name: 'Termiz', lat: 37.287, lon: 67.31, tz: 'Asia/Samarkand' },
  DEL: { city: 'Dehli', name: 'Indira Gandi', lat: 28.556, lon: 77.1, tz: 'Asia/Kolkata' },
  JED: { city: 'Jidda', name: 'Qirol Abdulaziz', lat: 21.68, lon: 39.157, tz: 'Asia/Riyadh' },
  PEK: { city: 'Pekin', name: 'Poytaxt aeroporti', lat: 40.08, lon: 116.585, tz: 'Asia/Shanghai' },
  BKK: { city: 'Bangkok', name: 'Suvarnabhumi', lat: 13.69, lon: 100.75, tz: 'Asia/Bangkok' },
  CDG: { city: 'Parij', name: 'Sharl de Goll', lat: 49.01, lon: 2.55, tz: 'Europe/Paris' },
  IST: { city: 'Istanbul', name: 'Istanbul', lat: 41.262, lon: 28.742, tz: 'Europe/Istanbul' },
  DXB: { city: 'Dubay', name: 'Dubai International', lat: 25.253, lon: 55.364, tz: 'Asia/Dubai' },
  GYD: { city: 'Boku', name: 'Haydar Aliyev', lat: 40.467, lon: 50.047, tz: 'Asia/Baku' },
  ALA: { city: 'Olmaota', name: 'Olmaota', lat: 43.352, lon: 77.04, tz: 'Asia/Almaty' },
  FRA: { city: 'Frankfurt', name: 'Frankfurt am Main', lat: 50.033, lon: 8.571, tz: 'Europe/Berlin' },
  LHR: { city: 'London', name: 'Heathrow', lat: 51.47, lon: -0.454, tz: 'Europe/London' },
  ICN: { city: 'Seul', name: 'Incheon', lat: 37.469, lon: 126.451, tz: 'Asia/Seoul' },
  JFK: { city: 'Nyu-York', name: 'John F. Kennedy', lat: 40.64, lon: -73.779, tz: 'America/New_York' },
}
export function distance(a, b) {
  const r = Math.PI / 180, A = AIRPORTS[a], B = AIRPORTS[b]
  const h = Math.sin(((B.lat - A.lat) * r) / 2) ** 2 + Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(((B.lon - A.lon) * r) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)))
}
