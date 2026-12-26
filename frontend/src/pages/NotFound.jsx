import { useLocation } from 'react-router-dom'
import ErrorPage from '../components/ErrorPage'

// Shown for any URL that does not match a route (see App.jsx).
export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <ErrorPage
      code="404"
      title="Page not found"
      message="The page you are looking for does not exist or may have moved."
      detail={<>We could not find <code>{pathname}</code>.</>}
      actions={[
        { label: 'Go home', to: '/' },
        { label: 'Explore stadiums', to: '/stadiums' },
      ]}
    />
  )
}
