import { useLocation, useNavigate } from 'react-router-dom'
import ErrorPage from '../components/ErrorPage'

// Shown at /500. Layout sends users here when a page cannot load because the
// server is down or returned an error; location.state.from is the page that failed.
export default function ServerError() {
  const navigate = useNavigate()
  const from = useLocation().state?.from

  function tryAgain() {
    if (from) navigate(from, { replace: true })
    else navigate(-1)
  }

  return (
    <ErrorPage
      code="500"
      title="Something went wrong on our end"
      message="The server ran into a problem or could not be reached. Please try again in a moment."
      detail={from ? <>We could not load <code>{from}</code>.</> : null}
      actions={[
        { label: 'Try again', onClick: tryAgain },
        { label: 'Go home', to: '/' },
      ]}
    />
  )
}
