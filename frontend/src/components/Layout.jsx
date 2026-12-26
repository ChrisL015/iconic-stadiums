import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { SERVER_ERROR_EVENT } from '../api'
import Navbar from './Navbar'
import Footer from './Footer'

export default function Layout() {
  const navigate = useNavigate()

  // When a page cannot load its data because of a server problem, show the 500 page.
  // replace: true keeps the broken page out of the history; "Try again" returns to it.
  useEffect(() => {
    function showServerError() {
      // BrowserRouter keeps the real URL in sync, so window.location is the current page
      const { pathname, search } = window.location
      if (pathname === '/500') return
      navigate('/500', { replace: true, state: { from: pathname + search } })
    }
    window.addEventListener(SERVER_ERROR_EVENT, showServerError)
    return () => window.removeEventListener(SERVER_ERROR_EVENT, showServerError)
  }, [navigate])

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1 container py-4">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
