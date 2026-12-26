import { useState } from 'react'

const STARS = [1, 2, 3, 4, 5]

// How much of star n is filled for a rating: 1 (full), 0.5 (half) or 0 (empty).
const fillFor = (value, n) => (value >= n ? 1 : value >= n - 0.5 ? 0.5 : 0)

// One star drawn as an empty star with a filled star clipped on top (half or full width).
function Star({ fill, size }) {
  return (
    <span className="position-relative d-inline-block lh-1" style={{ fontSize: size }} aria-hidden="true">
      <span>☆</span>
      {fill > 0 && (
        <span
          className="position-absolute top-0 start-0 overflow-hidden text-nowrap"
          style={{ width: fill === 1 ? '100%' : '50%' }}
        >
          ★
        </span>
      )}
    </span>
  )
}

// Shows 0.5 to 5 stars in half-star steps. Pass onChange to make it clickable:
// the left half of a star picks n - 0.5, the right half picks n.
export default function StarRating({ value, onChange, size = '1.1rem' }) {
  const [hover, setHover] = useState(null)

  if (!onChange) {
    return (
      <span className="text-warning d-inline-flex gap-1" role="img" aria-label={`${value} out of 5 stars`}>
        {STARS.map((n) => (
          <Star key={n} fill={fillFor(value, n)} size={size} />
        ))}
      </span>
    )
  }

  const shown = hover ?? value

  return (
    <div className="d-inline-flex align-items-center gap-2">
      <div
        role="radiogroup"
        aria-label="Rating"
        className="d-inline-flex gap-1 text-warning"
        onMouseLeave={() => setHover(null)}
      >
        {STARS.map((n) => (
          <span key={n} className="position-relative d-inline-block">
            <Star fill={fillFor(shown, n)} size="1.6rem" />
            {[n - 0.5, n].map((half, i) => (
              <button
                key={half}
                type="button"
                role="radio"
                aria-checked={value === half}
                aria-label={`${half} star${half === 1 ? '' : 's'}`}
                className="position-absolute top-0 h-100 p-0 border-0 bg-transparent"
                style={{ left: i ? '50%' : 0, width: '50%', cursor: 'pointer' }}
                onMouseEnter={() => setHover(half)}
                onFocus={() => setHover(half)}
                onBlur={() => setHover(null)}
                onClick={() => onChange(half)}
              />
            ))}
          </span>
        ))}
      </div>
      <span className="small text-body-secondary">{value ? `${value} / 5` : 'No rating yet'}</span>
    </div>
  )
}
