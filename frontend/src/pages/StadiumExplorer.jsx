import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api'
import StadiumCard from '../components/StadiumCard'
import Pagination from '../components/Pagination'
import FilterBar from '../components/FilterBar'

const LEAGUES = ['NFL', 'MLB', 'MLS']
const SORTS = ['name', 'capacityAsc', 'capacityDesc', 'yearAsc', 'yearDesc']

export default function StadiumExplorer() {
  // Filters live in the URL, so links like /stadiums?league=NFL work and Back behaves
  const [params, setParams] = useSearchParams()
  const leagueParam = params.get('league')?.toUpperCase()
  const league = LEAGUES.includes(leagueParam) ? leagueParam : ''
  const search = params.get('search') ?? ''
  const sortParam = params.get('sort')
  const sort = SORTS.includes(sortParam) ? sortParam : 'name'
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)

  const query = new URLSearchParams({ page, limit: 9, sort })
  if (league) query.set('league', league)
  if (search) query.set('search', search)
  const queryString = query.toString()

  // The saved result remembers which query it answers; anything else means loading
  const [result, setResult] = useState({ query: null })
  const loading = result.query !== queryString

  useEffect(() => {
    let ignore = false
    apiFetch(`/api/stadiums?${queryString}`)
      .then((data) => !ignore && setResult({ query: queryString, data }))
      .catch((err) => !ignore && setResult({ query: queryString, error: err.message }))
    return () => {
      ignore = true
    }
  }, [queryString])

  // Changing a filter goes back to page 1
  function updateParams(changes) {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  let content
  if (loading) {
    content = (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading stadiums</span>
      </div>
    )
  } else if (result.error) {
    content = (
      <div className="alert alert-danger" role="alert">
        {result.error}
      </div>
    )
  } else if (!result.data.stadiums.length) {
    content = (
      <div className="text-center py-5">
        <p>No stadiums found.</p>
        {page > 1 && (
          <button type="button" className="btn btn-outline-primary" onClick={() => updateParams({})}>
            Go to first page
          </button>
        )}
      </div>
    )
  } else {
    const { stadiums, total, totalPages } = result.data
    content = (
      <>
        <p className="text-body-secondary" role="status">
          {total} {total === 1 ? 'stadium' : 'stadiums'}
        </p>
        <div className="row g-4">
          {stadiums.map((stadium) => (
            <div className="col-sm-6 col-lg-4" key={stadium._id}>
              <StadiumCard stadium={stadium} />
            </div>
          ))}
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={(n) => updateParams({ page: n > 1 ? n : '' })} />
      </>
    )
  }

  return (
    <>
      <h1 className="mb-4">Stadium Explorer</h1>

      <ul className="nav nav-pills mb-4">
        {['', ...LEAGUES].map((code) => (
          <li className="nav-item" key={code || 'all'}>
            <button
              type="button"
              className={`nav-link${league === code ? ' active' : ''}`}
              aria-pressed={league === code}
              onClick={() => updateParams({ league: code })}
            >
              {code || 'All'}
            </button>
          </li>
        ))}
      </ul>

      <FilterBar search={search} sort={sort} onChange={updateParams} />

      {content}
    </>
  )
}
