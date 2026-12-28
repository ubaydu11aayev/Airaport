import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Plane } from 'lucide-react'
import '@fontsource-variable/overpass'
import './styles.css'
import { api, ROLE } from './lib.js'
import { Ctx, useAuth } from './auth.js'
import Auth from './pages/Auth.jsx'
import Board from './pages/Board.jsx'
import Search from './pages/Search.jsx'
import Flight from './pages/Flight.jsx'
import Fleet from './pages/Fleet.jsx'
import Tickets from './pages/Tickets.jsx'
import Staff from './pages/Staff.jsx'
import Admin from './pages/Admin.jsx'

function Layout() {
  const { user, setUser } = useAuth(), nav = useNavigate()
  const out = async () => { try { await api('/auth/logout', 'POST') } finally { setUser(null); nav('/login') } }
  return (
    <>
      <header className="top">
        <Link to="/" className="logo"><Plane size={22} aria-hidden /> SkyPort</Link>
        <nav aria-label="Asosiy">
          <NavLink to="/" end>Tablo</NavLink>
          <NavLink to="/search">Chipta olish</NavLink>
          <NavLink to="/fleet">Samolyotlar</NavLink>
          {user && <NavLink to="/tickets">Chiptalarim</NavLink>}
          {user && user.role !== 'passenger' && <NavLink to="/staff">Xodim</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        {user ? <div className="me"><span><b>{user.name}</b><small>{ROLE[user.role]}</small></span><button className="icon" onClick={out} aria-label="Chiqish" title="Chiqish"><LogOut size={19} /></button></div>
          : <Link className="btn light" to="/login">Kirish</Link>}
      </header>
      <main><Outlet /></main>
    </>
  )
}
function Need({ roles, children }) {
  const { user } = useAuth(), loc = useLocation()
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  if (roles && !roles.includes(user.role)) return <section className="page"><h1>Ruxsat yo‘q</h1><p>Bu bo‘lim faqat aeroport xodimlari uchun.</p></section>
  return children
}
function App() {
  const [user, setUser] = useState(), [err, setErr] = useState('')
  useEffect(() => { api('/auth/me').then((d) => setUser(d.user), (e) => { setErr(e.message); setUser(null) }) }, [])
  if (user === undefined) return <p className="boot">Yuklanmoqda…</p>
  if (err) return <p className="boot">{err}</p>
  return (
    <Ctx.Provider value={{ user, setUser }}>
      <Routes>
        {['login', 'register', 'forgot', 'reset'].map((m) => <Route key={m} path={m} element={<Auth mode={m} />} />)}
        <Route element={<Layout />}>
          <Route index element={<Board />} />
          <Route path="search" element={<Search />} />
          <Route path="flight/:id" element={<Flight />} />
          <Route path="fleet" element={<Fleet />} />
          <Route path="tickets" element={<Need><Tickets /></Need>} />
          <Route path="staff" element={<Need roles={['staff', 'admin']}><Staff /></Need>} />
          <Route path="admin" element={<Need roles={['admin']}><Admin /></Need>} />
          <Route path="*" element={<section className="page"><h1>Sahifa topilmadi</h1><Link to="/">Tabloga qaytish</Link></section>} />
        </Route>
      </Routes>
    </Ctx.Provider>
  )
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>)
