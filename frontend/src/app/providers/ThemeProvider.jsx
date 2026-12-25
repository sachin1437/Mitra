import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'vite-ui-theme' // kept so returning visitors keep their choice
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  // public/theme.js has already set the class, before the first paint.
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('light') ? 'light' : 'dark'))

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', theme === 'light')
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f5f1f6' : '#1b1118')
    try { localStorage.setItem(STORAGE_KEY, theme) } catch { /* private browsing */ }
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
