import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from './api'

// Loads a GET path. `reload()` fetches it again (after an add, edit or delete).
export default function useApi(path) {
  const [reloads, setReloads] = useState(0)
  const key = `${reloads}:${path}`
  // The saved result remembers which request it answers; anything else means loading
  const [result, setResult] = useState({ key: null })

  useEffect(() => {
    let ignore = false
    apiFetch(path)
      .then((data) => !ignore && setResult({ key, data }))
      .catch((err) => !ignore && setResult({ key, error: err.message }))
    return () => {
      ignore = true
    }
  }, [key, path])

  const reload = useCallback(() => setReloads((n) => n + 1), [])
  return { loading: result.key !== key, data: result.data, error: result.error, reload }
}
