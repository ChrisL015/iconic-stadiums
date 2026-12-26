import { useState } from 'react'
import StarRating from './StarRating'

const NOTE_MAX = 500

// Today's date as YYYY-MM-DD in the user's own time zone.
const today = () => new Date().toLocaleDateString('en-CA')

function validate({ dateVisited, rating, note }) {
  if (!dateVisited) return 'Pick the date you visited.'
  if (dateVisited > today()) return 'The visit date cannot be in the future.'
  if (!rating) return 'Give the stadium a rating from 0.5 to 5 stars.'
  if (note.length > NOTE_MAX) return `Keep your note to ${NOTE_MAX} characters or fewer.`
  return null
}

// Used to add a visit (Stadium Details page) and to edit one (Visited Stadiums page).
// onSubmit receives { dateVisited, rating, note } and may throw; its message is shown.
export default function VisitForm({ initial, submitLabel = 'Save', onSubmit, onCancel }) {
  const [dateVisited, setDateVisited] = useState(initial?.dateVisited?.slice(0, 10) ?? today())
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [note, setNote] = useState(initial?.note ?? '')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const values = { dateVisited, rating, note: note.trim() }
    const problem = validate(values)
    if (problem) return setError(problem)

    setError(null)
    setSaving(true)
    try {
      await onSubmit(values)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row g-3">
        <div className="col-sm-6">
          <label className="form-label" htmlFor="visit-date">Date visited</label>
          <input
            id="visit-date"
            type="date"
            className="form-control"
            max={today()}
            value={dateVisited}
            onChange={(e) => setDateVisited(e.target.value)}
            required
          />
        </div>
        <div className="col-sm-6">
          <span className="form-label d-block">Your rating</span>
          <StarRating value={rating} onChange={setRating} />
        </div>
        <div className="col-12">
          <label className="form-label" htmlFor="visit-note">Note (optional)</label>
          <textarea
            id="visit-note"
            className="form-control"
            rows={2}
            maxLength={NOTE_MAX}
            placeholder="Who you went with, the game, the food..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="form-text text-end">{note.length}/{NOTE_MAX}</div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 mt-2 mb-0" role="alert">{error}</div>}

      <div className="d-flex gap-2 mt-3">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
