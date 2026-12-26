import { Link } from 'react-router-dom'
import './Footer.css'

const leagues = [
  { code: 'NFL', color: '#ef4444' },
  { code: 'MLB', color: '#3b82f6' },
  { code: 'MLS', color: '#22c55e' },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="color-stripe" aria-hidden="true" />

      <div className="container py-5">
        <div className="row g-4">
          <div className="col-md-5">
            <Link to="/" className="site-footer__brand">
              <span>
                Iconic <strong>Stadiums</strong>
              </span>
            </Link>
            <p className="site-footer__tagline">
              The most iconic NFL, MLB and MLS stadiums in one place. Explore them, test yourself with the quiz, and
              keep track of the ones you have visited.
            </p>
          </div>

          <div className="col-6 col-md-3">
            <h2 className="site-footer__heading">Explore</h2>
            <ul className="site-footer__list">
              {leagues.map((league) => (
                <li key={league.code}>
                  <Link to={`/stadiums?league=${league.code}`}>
                    <span className="site-footer__dot" style={{ background: league.color }} />
                    {league.code} stadiums
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/quiz">
                  <span className="site-footer__dot" style={{ background: '#fbbf24' }} />
                  Stadium quiz
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-6 col-md-4">
            <h2 className="site-footer__heading">Project</h2>
            <ul className="site-footer__list">
              <li>
                <Link to="/about">About & FAQ</Link>
              </li>
              <li>
                <Link to="/about#data-sources">Data sources</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="site-footer__bottom">
        <div className="container d-flex flex-column flex-sm-row justify-content-between gap-1">
          <span>&copy; 2026 Team PL2 &middot; Connor Moroney &amp; Chris Lopez</span>
          <span>SE/COM S 3190 &middot; Iowa State University</span>
        </div>
      </div>
    </footer>
  )
}
