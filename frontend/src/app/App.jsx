import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ThemeProvider } from './providers/ThemeProvider'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Home from '@/pages/Home'

const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'))
const TermsPage = lazy(() => import('@/pages/TermsPage'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function ScrollToTarget() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView()
    else if (!hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash, key])
  return null
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <a className="skip" href="#content">Skip to content</a>
        <ScrollToTarget />
        <Header />
        <main id="content" tabIndex={-1}>
          <Suspense fallback={<div className="page-loading" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </BrowserRouter>
    </ThemeProvider>
  )
}
