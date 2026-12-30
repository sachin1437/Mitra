import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { useTheme } from '@/app/providers/ThemeProvider'
import DownloadButton from './DownloadButton'
import Logo from './Logo'

const LINKS = [
  ['What it does', '/#features'],
  ['Privacy', '/#privacy'],
  ['Safety', '/#safety'],
  ['Questions', '/#questions'],
]

export default function Header() {
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const headerRef = useRef(null)
  const menuButtonRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButtonRef.current?.focus()
    }
    const onPointer = (event) => { if (!headerRef.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <header className="site-header" ref={headerRef}>
      <div className="wrap site-header-row">
        <Link to="/" aria-label="Mitra, home" onClick={() => setOpen(false)}><Logo /></Link>
        <nav id="site-nav" aria-label="Main" data-open={open || undefined}>
          {LINKS.map(([label, to]) => <Link key={to} to={to} onClick={() => setOpen(false)}>{label}</Link>)}
        </nav>
        <div className="site-header-actions">
          <button type="button" className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <DownloadButton className="button-small">Download</DownloadButton>
          <button type="button" ref={menuButtonRef} className="icon-button menu-button" aria-expanded={open} aria-controls="site-nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  )
}
