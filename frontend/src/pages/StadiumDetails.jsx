import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { API_URL, apiFetch } from '../api'
import { getCurrentUser } from '../auth'
import StarRating from '../components/StarRating'
import VisitForm from '../components/VisitForm'
import ErrorPage from '../components/ErrorPage'
import './StadiumDetails.css'

const FACT_MAX = 500
// Listed in the order they appear on the page.
const FACT_TYPES = [
  { value: 'history', label: 'History', heading: 'History' },
  { value: 'fun-fact', label: 'Fun fact', heading: 'Fun facts' },
]
const LEAGUE_COLORS = { NFL: '#ef4444', MLB: '#3b82f6', MLS: '#22c55e' }

// Visit dates are stored as midnight UTC, so format them in UTC to avoid off-by-one days.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })

// Stadium images are stored as paths like "assets/images/x.jpg" and served by the backend.
function imageUrl(image) {
  if (!image) return null
  if (/^https?:\/\//.test(image)) return image
  return `${API_URL}/${image.replace(/^\/+/, '')}`
}

// A new key per stadium id resets all state when moving between stadiums.
export default function StadiumDetails() {
  const { id } = useParams()
  return <Details key={id} id={id} />
}

function Details({ id }) {
  const [stadium, setStadium] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notFound | error
  const [errorMessage, setErrorMessage] = useState('')
  const [related, setRelated] = useState([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    apiFetch(`/api/stadiums/${id}`)
      .then((data) => {
        if (!active) return
        setStadium(data)
        setStatus('ready')
        // Related stadiums are extra; if they fail the page still works.
        return apiFetch(`/api/stadiums?league=${data.league}&limit=4`)
          .then((list) => {
            if (active) setRelated(list.stadiums.filter((s) => s._id !== data._id).slice(0, 3))
          })
          .catch(() => {})
      })
      .catch((err) => {
        if (!active) return
        if (err.status === 400 || err.status === 404) {
          setStatus('notFound')
        } else {
          setErrorMessage(err.message)
          setStatus('error')
        }
      })
    return () => {
      active = false
    }
  }, [id, attempt])

  if (status === 'loading') {
    return (
      <div className="details-state" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <p className="mt-3 mb-0">Loading stadium...</p>
      </div>
    )
  }

  if (status === 'notFound') {
    return (
      <ErrorPage
        code="404"
        title="Stadium not found"
        message="This stadium does not exist or may have been removed."
        actions={[
          { label: 'Browse all stadiums', to: '/stadiums' },
          { label: 'Go home', to: '/' },
        ]}
      />
    )
  }

  if (status === 'error') {
    return (
      <div className="details-state">
        <h1 className="h3">Could not load this stadium</h1>
        <p>{errorMessage}</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setStatus('loading')
            setAttempt((n) => n + 1)
          }}
        >
          Try again
        </button>
      </div>
    )
  }

  const leagueColor = LEAGUE_COLORS[stadium.league] ?? '#64748b'

  return (
    <article className="stadium-details">
      <nav aria-label="Breadcrumb" className="mb-3">
        <Link to={`/stadiums?league=${stadium.league}`} className="details-back">
          &larr; Back to {stadium.league} stadiums
        </Link>
      </nav>

      <section className="details-hero">
        <div className="details-hero__image">
          {stadium.image ? (
            <img src={imageUrl(stadium.image)} alt={stadium.name} />
          ) : (
            <div className="details-hero__placeholder" aria-hidden="true">{stadium.name[0]}</div>
          )}
        </div>
        <div className="details-hero__body">
          <span className="details-league" style={{ background: leagueColor }}>{stadium.league}</span>
          <h1 className="details-title">{stadium.name}</h1>
          <p className="details-team">{stadium.team}</p>

          <dl className="details-stats">
            <div>
              <dt>City</dt>
              <dd>{stadium.city}</dd>
            </div>
            <div>
              <dt>Capacity</dt>
              <dd>{stadium.capacity.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Year built</dt>
              <dd>{stadium.yearBuilt}</dd>
            </div>
          </dl>

          <p className="details-description">{stadium.description}</p>
        </div>
      </section>

      <VisitSection stadiumId={stadium._id} />

      <FactsSection stadiumId={stadium._id} />

      {related.length > 0 && (
        <section className="details-section">
          <h2 className="details-heading">More {stadium.league} stadiums</h2>
          <div className="row g-3">
            {related.map((s) => (
              <div className="col-sm-6 col-lg-4" key={s._id}>
                <Link to={`/stadiums/${s._id}`} className="related-card">
                  {s.image && <img src={imageUrl(s.image)} alt="" loading="lazy" />}
                  <div className="related-card__body">
                    <strong>{s.name}</strong>
                    <span>{s.team}</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

// Lets a logged-in user mark this stadium as visited, or shows their visit if they already did.
function VisitSection({ stadiumId }) {
  const userId = getCurrentUser()?.id
  const [visit, setVisit] = useState(undefined) // undefined = still loading, null = not visited
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (!userId) return
    let active = true
    apiFetch('/api/visits')
      .then((data) => {
        if (active) setVisit(data.visits.find((v) => v.stadium?._id === stadiumId) ?? null)
      })
      .catch((err) => {
        if (active) setLoadError(err.message)
      })
    return () => {
      active = false
    }
  }, [stadiumId, userId, attempt])

  async function addVisit(values) {
    const created = await apiFetch('/api/visits', { method: 'POST', body: { ...values, stadium: stadiumId } })
    setVisit(created)
    setAdding(false)
  }

  let content
  if (!userId) {
    content = (
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span>Log in to mark this stadium as visited.</span>
        <Link to="/login" state={{ from: `/stadiums/${stadiumId}` }} className="btn btn-sm btn-primary">
          Log in
        </Link>
      </div>
    )
  } else if (loadError) {
    content = (
      <div className="alert alert-warning d-flex justify-content-between align-items-center mb-0" role="alert">
        <span>Could not check your visits: {loadError}</span>
        <button
          type="button"
          className="btn btn-sm btn-outline-dark"
          onClick={() => {
            setLoadError(null)
            setVisit(undefined)
            setAttempt((n) => n + 1)
          }}
        >
          Try again
        </button>
      </div>
    )
  } else if (visit === undefined) {
    content = <p className="text-muted mb-0" role="status">Checking your visits...</p>
  } else if (visit) {
    content = (
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <p className="mb-1">
            <span className="badge text-bg-success me-2">Visited</span>
            You visited on {formatDate(visit.dateVisited)}
          </p>
          <StarRating value={visit.rating} />
          {visit.note && <p className="mb-0 mt-1">{visit.note}</p>}
        </div>
        <Link to="/visits" className="btn btn-sm btn-outline-primary">View my visits</Link>
      </div>
    )
  } else if (adding) {
    content = <VisitForm submitLabel="Save visit" onSubmit={addVisit} onCancel={() => setAdding(false)} />
  } else {
    content = (
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span>Have you been here? Add it to your visited stadiums.</span>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setAdding(true)}>
          Mark as visited
        </button>
      </div>
    )
  }

  return (
    <section className="details-section">
      <h2 className="details-heading">Your visit</h2>
      {content}
    </section>
  )
}

// History and fun facts for one stadium. Admins can add, edit, and delete them here.
function FactsSection({ stadiumId }) {
  const isAdmin = getCurrentUser()?.role === 'admin'
  const [facts, setFacts] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let active = true
    apiFetch(`/api/facts?stadium=${stadiumId}`)
      .then((data) => {
        if (active) setFacts(data)
      })
      .catch((err) => {
        if (active) setLoadError(err.message)
      })
    return () => {
      active = false
    }
  }, [stadiumId, attempt])

  async function addFact(values) {
    const created = await apiFetch('/api/facts', { method: 'POST', body: { ...values, stadium: stadiumId } })
    setFacts((list) => [...list, created])
    setAdding(false)
  }

  async function updateFact(id, values) {
    const updated = await apiFetch(`/api/facts/${id}`, { method: 'PUT', body: values })
    setFacts((list) => list.map((f) => (f._id === id ? updated : f)))
  }

  async function deleteFact(id) {
    await apiFetch(`/api/facts/${id}`, { method: 'DELETE' })
    setFacts((list) => list.filter((f) => f._id !== id))
  }

  let content
  if (loadError) {
    content = (
      <div className="alert alert-warning d-flex justify-content-between align-items-center" role="alert">
        <span>Could not load facts: {loadError}</span>
        <button
          type="button"
          className="btn btn-sm btn-outline-dark"
          onClick={() => {
            setLoadError(null)
            setFacts(null)
            setAttempt((n) => n + 1)
          }}
        >
          Try again
        </button>
      </div>
    )
  } else if (!facts) {
    content = <p className="text-muted" role="status">Loading facts...</p>
  } else {
    content = FACT_TYPES.map(({ value, heading }) => {
      const group = facts.filter((f) => f.type === value)
      return (
        <div key={value} className="facts-group">
          <h3 className="facts-group__title">{heading}</h3>
          {group.length ? (
            <ul className="facts-list">
              {group.map((fact) => (
                <FactItem
                  key={fact._id}
                  fact={fact}
                  isAdmin={isAdmin}
                  onSave={(values) => updateFact(fact._id, values)}
                  onDelete={() => deleteFact(fact._id)}
                />
              ))}
            </ul>
          ) : (
            <p className="text-muted">No {heading.toLowerCase()} yet.</p>
          )}
        </div>
      )
    })
  }

  return (
    <section className="details-section">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="details-heading mb-0">History &amp; fun facts</h2>
        {isAdmin && facts && !adding && (
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setAdding(true)}>
            + Add fact
          </button>
        )}
      </div>

      {adding && (
        <div className="facts-form-card">
          <FactForm submitLabel="Add fact" onSubmit={addFact} onCancel={() => setAdding(false)} />
        </div>
      )}

      {content}
    </section>
  )
}

function FactItem({ fact, isAdmin, onSave, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  if (editing) {
    return (
      <li className="facts-list__item">
        <FactForm
          initial={fact}
          submitLabel="Save"
          onSubmit={async (values) => {
            await onSave(values)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await onDelete()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <li className="facts-list__item">
      <p className="mb-0">{fact.text}</p>
      {isAdmin && (
        <div className="facts-actions">
          {confirming ? (
            <>
              <span className="me-1">Delete this fact?</span>
              <button type="button" className="btn btn-sm btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Yes, delete'}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setConfirming(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setConfirming(true)}>
                Delete
              </button>
            </>
          )}
        </div>
      )}
      {error && <div className="text-danger small mt-1" role="alert">{error}</div>}
    </li>
  )
}

function FactForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [type, setType] = useState(initial?.type ?? 'fun-fact')
  const [text, setText] = useState(initial?.text ?? '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return setError('Write the fact before saving.')
    if (trimmed.length > FACT_MAX) return setError(`Keep the fact to ${FACT_MAX} characters or fewer.`)

    setError(null)
    setSaving(true)
    try {
      await onSubmit({ type, text: trimmed })
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const idBase = initial?._id ?? 'new'

  return (
    <form onSubmit={handleSubmit} noValidate className="fact-form">
      <div className="row g-2">
        <div className="col-sm-4">
          <label className="form-label small fw-semibold" htmlFor={`fact-type-${idBase}`}>Type</label>
          <select
            id={`fact-type-${idBase}`}
            className="form-select form-select-sm"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {FACT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div className="col-12">
          <label className="form-label small fw-semibold" htmlFor={`fact-text-${idBase}`}>Fact</label>
          <textarea
            id={`fact-text-${idBase}`}
            className="form-control form-control-sm"
            rows={2}
            maxLength={FACT_MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="form-text text-end">{text.length}/{FACT_MAX}</div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-1 px-2 small mb-2" role="alert">{error}</div>}

      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  )
}
