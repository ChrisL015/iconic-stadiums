import { useEffect, useReducer } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AUTH_CHANGE_EVENT, getCurrentUser } from '../auth'

// Wraps a page that needs a logged-in user (and optionally a role).
// Guests are sent to /login, which brings them back here after they log in.
// Logged-in users without the right role go to the home page.
// This only hides pages in the UI; the backend still checks every request.
export default function ProtectedRoute({ role, children }) {
  const location = useLocation()

  // Re-check when the user logs in or out (also in another tab).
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
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}
