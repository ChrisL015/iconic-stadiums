import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api'
import { imageUrl } from '../images'

export default function FeaturedStadium() {
  const [stadium, setStadium] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    apiFetch('/api/stadiums/featured')
      .then((data) => !ignore && setStadium(data))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [])

  let content
  if (error) {
    content = (
      <div className="alert alert-warning" role="alert">
        {error}
      </div>
    )
  } else if (!stadium) {
    content = (
      <div className="text-center py-4" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading stadium of the day</span>
      </div>
    )
  } else {
    content = (
      <div className="card shadow-sm overflow-hidden">
        <div className="row g-0">
          <div className="col-md-5">
            <img src={imageUrl(stadium.image)} alt={stadium.name} className="featured-image" />
          </div>
          <div className="col-md-7">
            <div className="card-body p-4">
              <h3 className="card-title h4">{stadium.name}</h3>
              <p className="text-body-secondary">
                {stadium.team} &middot; {stadium.city}
              </p>
              <p className="fw-semibold">
                Capacity: {stadium.capacity.toLocaleString('en-US')} | Built: {stadium.yearBuilt}
              </p>
              <p className="featured-description">{stadium.description}</p>
              <Link to={`/stadiums/${stadium._id}`} className="btn btn-primary">
                Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section aria-labelledby="featured-heading">
      <h2 id="featured-heading" className="text-center mb-4">
        Stadium of the Day
      </h2>
      {content}
    </section>
  )
}
