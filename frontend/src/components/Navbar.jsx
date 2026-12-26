import { useEffect, useReducer, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AUTH_CHANGE_EVENT, getCurrentUser, logout } from '../auth'
import './Navbar.css'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  // Re-render on route changes and on login/logout (also in other tabs),
  // so the links always match who is logged in.
  useLocation()
  const [, refresh] = useReducer((n) => n + 1, 0)
  useEffect(() => {
    window.addEventListener(AUTH_CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  const user = getCurrentUser()

  const links = [
    { to: '/', label: 'Home', end: true },
    { to: '/stadiums', label: 'Stadiums' },
    { to: '/quiz', label: 'Quiz' },
    user && { to: '/visits', label: 'My Visits' },
    user?.role === 'admin' && { to: '/admin', label: 'Admin' },
    { to: '/about', label: 'About & FAQ' },
  ].filter(Boolean)

  const close = () => setOpen(false)

  function handleLogout() {
    logout()
    close()
    navigate('/')
  }

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main">
        <div className="container site-nav__inner">
          <Link to="/" className="site-brand" onClick={close}>
            <span>
              Iconic <strong>Stadiums</strong>
            </span>
          </Link>

          <button
            type="button"
            className="site-nav__toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="main-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <span />
          </button>

          <div id="main-menu" className={`site-nav__menu${open ? ' is-open' : ''}`}>
            <ul className="site-nav__links">
              {links.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={link.end} className="site-nav__link" onClick={close}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>

            {user ? (
              <button type="button" className="site-nav__cta" onClick={handleLogout}>
                Log out
              </button>
            ) : (
              <NavLink to="/login" className="site-nav__cta" onClick={close}>
                Log in
              </NavLink>
            )}
          </div>
        </div>
      </nav>
      <div className="color-stripe" aria-hidden="true" />
    </header>
  )
}
