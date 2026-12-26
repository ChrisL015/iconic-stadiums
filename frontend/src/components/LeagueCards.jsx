import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api'

const LEAGUES = [
  { code: 'NFL', sport: 'Football', color: '#ef4444' },
  { code: 'MLB', sport: 'Baseball', color: '#3b82f6' },
  { code: 'MLS', sport: 'Soccer', color: '#22c55e' },
]

export default function LeagueCards() {
  const [counts, setCounts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    apiFetch('/api/stadiums/counts')
      .then((data) => !ignore && setCounts(data))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [])

  function countText(code) {
    if (error) return 'Count unavailable'
    if (!counts) return 'Loading...'
    return `${counts[code]} ${counts[code] === 1 ? 'stadium' : 'stadiums'}`
  }

  return (
    <section className="mb-5" aria-labelledby="league-heading">
      <h2 id="league-heading" className="text-center mb-4">
        Explore by League
      </h2>
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      <div className="row g-4">
        {LEAGUES.map((league) => (
          <div className="col-md-4" key={league.code}>
            <div className="card h-100 text-center shadow-sm league-card" style={{ borderTopColor: league.color }}>
              <div className="card-body py-4">
                <h3 className="card-title h4">{league.code} Stadiums</h3>
                <p className="text-body-secondary mb-2">{league.sport}</p>
                <p className="fs-5 fw-semibold">{countText(league.code)}</p>
                <Link to={`/stadiums?league=${league.code}`} className="btn btn-outline-primary">
                  View {league.code} Stadiums
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
