import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Plane } from 'lucide-react'
import AircraftViewer from '../components/AircraftViewer.jsx'
import { api } from '../lib.js'
import { useAuth } from '../auth.js'

const T = {
  login: ['Xush kelibsiz', 'Kirish'], register: ['Hisob ochish', 'Ro‘yxatdan o‘tish'],
  forgot: ['Parolni tiklash', 'Havola olish'], reset: ['Yangi parol', 'Parolni saqlash'],
}
export default function Auth({ mode }) {
  const { user, setUser } = useAuth(), nav = useNavigate(), loc = useLocation(), from = loc.state?.from || '/'
  const [err, setErr] = useState(''), [msg, setMsg] = useState(loc.state?.msg || ''), [busy, setBusy] = useState(false), [show, setShow] = useState(false)
  useEffect(() => { setErr(''); setMsg(loc.state?.msg || '') }, [mode])
  useEffect(() => { if (user) nav(from, { replace: true }) }, [user])
  const submit = async (e) => {
    e.preventDefault()
    const d = Object.fromEntries(new FormData(e.currentTarget))
    if (mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(d.email)) return setErr('Email manzilini to‘liq yozing, masalan ism@pochta.uz')
    if ((mode === 'register' || mode === 'reset') && d.password.length < 8) return setErr('Parol kamida 8 ta belgidan iborat bo‘lsin')
    setBusy(true); setErr('')
    try {
      if (mode === 'forgot') { await api('/auth/forgot', 'POST', d); setMsg('Agar bu email ro‘yxatda bo‘lsa, tiklash havolasi yaratildi. Email xizmati ulanmagan: havolani sayt egasi server jurnalidan olib beradi.') }
      else if (mode === 'reset') { await api('/auth/reset', 'POST', { ...d, token: loc.hash.slice(1) }); nav('/login', { state: { msg: 'Parol yangilandi. Endi kiring.' } }) }
      else setUser((await api('/auth/' + mode, 'POST', d)).user)
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  return (
    <div className="auth">
      <div className="auth-sky"><AircraftViewer type="b787" reg="UK-SP78" time="dusk" hero /></div>
      <Link to="/" className="logo auth-logo"><Plane size={24} aria-hidden /> SkyPort</Link>
      <form className="auth-card" onSubmit={submit} noValidate key={mode}>
        <h1>{T[mode][0]}</h1>
        {mode === 'forgot' && <p>Hisobingiz emailini yozing.</p>}
        {msg && <p className="note ok" role="status">{msg}</p>}
        {mode === 'register' && <label>Ism va familiya<input name="name" autoComplete="name" required autoFocus /></label>}
        {mode !== 'reset' && <label>Email<input name="email" type="email" autoComplete="email" required autoFocus={mode !== 'register'} /></label>}
        {mode !== 'forgot' && <label>Parol
          <span className="pw"><input name="password" type={show ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
            <button type="button" className="icon" onClick={() => setShow(!show)} aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></span>
          {mode !== 'login' && <small>Kamida 8 ta belgi</small>}</label>}
        {err && <p className="note bad" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Kuting…' : T[mode][1]}</button>
        <div className="auth-links">
          {mode === 'login' && <><Link to="/forgot">Parolni unutdingizmi?</Link><Link to="/register" state={loc.state}>Hisob ochish</Link></>}
          {mode !== 'login' && <Link to="/login" state={{ from }}>Kirish sahifasiga qaytish</Link>}
        </div>
      </form>
    </div>
  )
}
