import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api'
import { imageUrl } from '../images'
import StarRating from '../components/StarRating'
import VisitForm from '../components/VisitForm'

// Visit dates are stored as midnight UTC, so format them in UTC to avoid off-by-one days.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })

function SummaryCard({ label, value }) {
  return (
    <div className="col-sm-6">
      <div className="card text-center h-100 shadow-sm">
        <div className="card-body">
          <div className="text-body-secondary small text-uppercase">{label}</div>
          <div className="fs-3 fw-semibold">{value}</div>
        </div>
      </div>
    </div>
  )
}

function VisitCard({ visit, onSave, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [removeError, setRemoveError] = useState(null)
  const { stadium } = visit

  async function handleSave(values) {
    await onSave(visit._id, values)
    setEditing(false)
  }

  async function handleRemove() {
    setRemoveError(null)
    try {
      await onRemove(visit._id)
    } catch (err) {
      setRemoveError(err.message)
      setConfirming(false)
    }
  }

  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <div className="d-flex flex-column flex-sm-row gap-3">
          {stadium.image ? (
            <img
              src={imageUrl(stadium.image)}
              alt={stadium.name}
              className="rounded object-fit-cover flex-shrink-0"
              style={{ width: 140, height: 95 }}
            />
          ) : (
            <div
              className="rounded bg-body-secondary d-flex align-items-center justify-content-center text-body-secondary flex-shrink-0"
              style={{ width: 140, height: 95 }}
            >
              No image
            </div>
          )}

          <div className="flex-grow-1">
            <h2 className="h5 mb-1">
              <Link to={`/stadiums/${stadium._id}`}>{stadium.name}</Link>
              {stadium.team && <span className="text-body-secondary fw-normal"> - {stadium.team}</span>}
            </h2>
            <div className="small text-body-secondary mb-1">
              Visited {formatDate(visit.dateVisited)}
              {stadium.league && <span className="badge text-bg-secondary ms-2">{stadium.league}</span>}
            </div>
            <StarRating value={visit.rating} />
            {visit.note && <p className="mb-0 mt-1">{visit.note}</p>}
          </div>

          {!editing && (
            <div className="d-flex flex-sm-column gap-2 align-items-start">
              {confirming ? (
                <>
                  <span className="small">Remove this visit?</span>
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-danger" onClick={handleRemove}>Remove</button>
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setConfirming(false)}>
                      Keep
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button className="btn btn-sm btn-outline-primary" onClick={() => setEditing(true)}>Edit</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => setConfirming(true)}>Remove</button>
                </>
              )}
            </div>
          )}
        </div>

        {removeError && <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">{removeError}</div>}

        {editing && (
          <div className="border-top mt-3 pt-3">
            <VisitForm
              initial={visit}
              submitLabel="Save changes"
              onSubmit={handleSave}
              onCancel={() => setEditing(false)}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default function VisitedStadiums() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/visits')
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err))
    return () => {
      cancelled = true
    }
  }, [])

  async function reload() {
    try {
      setData(await apiFetch('/api/visits'))
      setError(null)
    } catch (err) {
      setError(err)
    }
  }

  function retry() {
    setError(null)
    setData(null)
    reload()
  }

  // After an edit or removal, reload so the list order and summary stay correct.
  async function saveVisit(id, values) {
    await apiFetch(`/api/visits/${id}`, { method: 'PUT', body: values })
    await reload()
  }

  async function removeVisit(id) {
    await apiFetch(`/api/visits/${id}`, { method: 'DELETE' })
    await reload()
  }

  let content
  if (!data && !error) {
    content = (
      <div className="text-center py-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading your visits...</span>
        </div>
      </div>
    )
  } else if (error?.status === 401) {
    content = (
      <div className="alert alert-info d-flex justify-content-between align-items-center">
        <span>Log in to track the stadiums you have visited.</span>
        <Link to="/login" state={{ from: '/visits' }} className="btn btn-sm btn-primary">Log in</Link>
      </div>
    )
  } else if (error) {
    content = (
      <div className="alert alert-danger d-flex justify-content-between align-items-center">
        <span>{error.message}</span>
        <button className="btn btn-sm btn-outline-danger" onClick={retry}>Try again</button>
      </div>
    )
  } else {
    const { visits, summary } = data
    content = (
      <>
        <div className="row g-3 mb-4">
          <SummaryCard label="Stadiums visited" value={`${summary.visited} of ${summary.total}`} />
          <SummaryCard
            label="Average rating"
            value={summary.averageRating === null ? '-' : `${summary.averageRating.toFixed(1)} / 5.0`}
          />
        </div>

        {visits.length === 0 ? (
          <div className="text-center py-5 border rounded">
            <p className="mb-3">You have not marked any stadiums as visited yet.</p>
            <Link to="/stadiums" className="btn btn-primary">Explore stadiums</Link>
          </div>
        ) : (
          visits.map((visit) => (
            <VisitCard key={visit._id} visit={visit} onSave={saveVisit} onRemove={removeVisit} />
          ))
        )}
      </>
    )
  }

  return (
    <section>
      <h1 className="mb-4">My Visited Stadiums</h1>
      {content}
    </section>
  )
}
