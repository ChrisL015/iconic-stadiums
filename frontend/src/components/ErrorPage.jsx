import { Link } from 'react-router-dom'
import './ErrorPage.css'

// Shared layout for the 404 and 500 pages. The navbar and footer come from Layout.
// actions: [{ label, to }] for links, or [{ label, onClick }] for buttons. The first one is the main action.
export default function ErrorPage({ code, title, message, detail, actions = [] }) {
  return (
    <section className="error-page" aria-labelledby="error-title">
      <p className="error-page__code" aria-hidden="true">{code}</p>
      <h1 id="error-title" className="error-page__title">
        <span className="visually-hidden">Error {code}: </span>
        {title}
      </h1>
      <p className="error-page__message">{message}</p>
      {detail && <p className="error-page__detail">{detail}</p>}

      {actions.length > 0 && (
        <div className="error-page__actions">
          {actions.map((action, i) => {
            const className = i === 0 ? 'btn btn-primary' : 'btn btn-outline-primary'
            return action.to ? (
              <Link key={action.label} to={action.to} className={className}>
                {action.label}
              </Link>
            ) : (
              <button key={action.label} type="button" className={className} onClick={action.onClick}>
                {action.label}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
