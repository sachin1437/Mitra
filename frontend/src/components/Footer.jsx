import { Link } from 'react-router-dom'
import { HELPLINE } from '@/site'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer-row">
        <Logo />
        <nav aria-label="Footer">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms</Link>
          <a href={`tel:${HELPLINE.number}`}>{HELPLINE.name} {HELPLINE.number}</a>
        </nav>
        <p>© {new Date().getFullYear()} Mitra AI. All rights reserved.</p>
      </div>
    </footer>
  )
}
