// The Login page saves the token under this key after a successful login.
export const TOKEN_KEY = 'token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

// Reads { id, role } from the saved login token so the UI can show the right links.
// This is for display only; the backend still checks the token on every request.
export function getCurrentUser() {
  const token = getToken()
  if (!token) return null
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(part))
    if (payload.exp && payload.exp * 1000 < Date.now()) return null
    return { id: payload.id, role: payload.role }
  } catch {
    return null
  }
}

// Fired whenever the user logs in or out, so the navbar can update right away.
export const AUTH_CHANGE_EVENT = 'authchange'

export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    return false
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
  return true
}

export function logout() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage unavailable (private mode); nothing to clear.
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}
