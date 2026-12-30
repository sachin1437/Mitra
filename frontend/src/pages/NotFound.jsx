import { Link } from 'react-router-dom'
import { usePageTitle } from './usePageTitle'

export default function NotFound() {
  usePageTitle('Page not found')
  return (
    <div className="wrap legal">
      <h1>This page isn’t here.</h1>
      <p>The link may be old or mistyped.</p>
      <Link className="button" to="/">Go to the home page</Link>
    </div>
  )
}
