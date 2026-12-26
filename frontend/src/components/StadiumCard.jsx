import { Link } from 'react-router-dom'
import { imageUrl } from '../images'
import './StadiumCard.css'

export default function StadiumCard({ stadium }) {
  return (
    <div className="card h-100 shadow-sm">
      <img src={imageUrl(stadium.image)} alt={stadium.name} className="card-img-top stadium-card__image" />
      <div className="card-body d-flex flex-column">
        <h2 className="card-title h5">{stadium.name}</h2>
        <p className="text-body-secondary mb-2">
          {stadium.team} &middot; {stadium.city}
        </p>
        <p className="mb-3">
          Capacity: {stadium.capacity.toLocaleString('en-US')}
          <br />
          Built: {stadium.yearBuilt}
        </p>
        <Link to={`/stadiums/${stadium._id}`} className="btn btn-primary mt-auto">
          Details
        </Link>
      </div>
    </div>
  )
}
