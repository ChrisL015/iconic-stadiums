import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../api'
import { imageUrl } from '../images'
import LeagueCards from '../components/LeagueCards'
import FeaturedStadium from '../components/FeaturedStadium'
import './Home.css'

export default function Home() {
  const [heroImage, setHeroImage] = useState('')

  // The hero shows the largest stadium in the database
  useEffect(() => {
    let ignore = false
    apiFetch('/api/stadiums?sort=capacityDesc&limit=1')
      .then((data) => !ignore && setHeroImage(imageUrl(data.stadiums[0]?.image)))
      .catch(() => {}) // the hero keeps its plain gradient
    return () => {
      ignore = true
    }
  }, [])

  const overlay = 'linear-gradient(rgba(11, 29, 58, 0.65), rgba(11, 29, 58, 0.8))'

  return (
    <>
      <section
        className="home-hero text-center text-white rounded-4 px-3 mb-4"
        style={heroImage ? { backgroundImage: `${overlay}, url("${heroImage}")` } : undefined}
      >
        <h1 className="display-4 fw-bold">Iconic Stadiums</h1>
        <p className="lead">Discover the places where NFL, MLB and MLS history is made.</p>
        <Link to="/stadiums" className="btn btn-warning btn-lg fw-semibold">
          Explore
        </Link>
      </section>

      <p className="home-intro text-center mx-auto mb-5">
        Stadium information is often scattered across many websites. Iconic Stadiums brings it into one place, so you
        can browse and compare venues, test yourself with the quiz, and keep track of the ones you have visited.
      </p>

      <LeagueCards />
      <FeaturedStadium />
    </>
  )
}
