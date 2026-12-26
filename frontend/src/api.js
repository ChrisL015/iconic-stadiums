import { getToken } from './auth'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

// Fired when a page fails to load because the server is down or returned a 5xx error.
// Layout listens for it and shows the 500 page. Only GET requests fire it, so a failed
// save keeps the user on their form with the error message instead.
export const SERVER_ERROR_EVENT = 'servererror'

function reportServerError(method, path) {
  if (method === 'GET') window.dispatchEvent(new CustomEvent(SERVER_ERROR_EVENT, { detail: { path } }))
}

// fetch wrapper: sends JSON (or FormData) + the auth token and throws an Error with
// .status, .data and the server's message when the response is not OK.
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const headers = {}
  // FormData (file uploads) is sent as is; the browser sets its Content-Type
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    })
  } catch {
    const err = new Error('Could not reach the server. Check your connection and try again.')
    err.status = 0
    reportServerError(method, path)
    throw err
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(data?.message || data?.error || `Request failed (${res.status})`)
    err.status = res.status
    err.data = data // lets forms show the server's per-field errors
    if (res.status >= 500) reportServerError(method, path)
    throw err
  }
  return data
}
