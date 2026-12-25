import { useEffect, useRef, useState } from 'react'

const LINES = ['hey. long day?', 'no rush. start anywhere.', "i'm up too.", 'kya chal raha hai?']

function canAnimate() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData
}

/**
 * The robot, inside a box that belongs to it, so it can never cover the page.
 * A still picture shows first and stays if 3D is unavailable. The 3D version only
 * runs while the box is on screen.
 */
export default function Robot({ talks = false, priority = false }) {
  const hostRef = useRef(null)
  const [near, setNear] = useState(false)
  const [live, setLive] = useState(false)
  const [line, setLine] = useState(-1)

  useEffect(() => {
    if (!canAnimate()) return undefined
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: '100px' })
    observer.observe(hostRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!near) return undefined
    const abort = new AbortController()
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    hostRef.current.append(canvas)
    const showStill = () => setLive(false)

    const start = () => import('./mountRobot')
      .then(({ mountRobot }) => mountRobot(canvas, { signal: abort.signal, onLost: showStill }))
      .then(() => { if (!abort.signal.aborted) setLive(true) })
      .catch(showStill)
    // Let the words and buttons settle before spending time on 3D.
    const timer = setTimeout(start, 300)

    return () => {
      clearTimeout(timer)
      abort.abort()
      canvas.remove()
      showStill()
    }
  }, [near])

  const speak = () => {
    setLine((current) => (current + 1) % LINES.length)
    hostRef.current.dispatchEvent(new Event('robot:hop'))
  }

  const still = (
    <img src="/robot.webp" width="900" height="900" alt="" fetchPriority={priority ? 'high' : 'auto'} loading={priority ? 'eager' : 'lazy'} />
  )

  return (
    <div className="robot" data-live={live || undefined}>
      {talks ? (
        <button type="button" className="robot-body" ref={hostRef} onClick={speak} aria-label="Say hi to Mitra">{still}</button>
      ) : (
        <div className="robot-body" ref={hostRef}>{still}</div>
      )}
      {talks && (
        <p className="robot-line" role="status">{line >= 0 && <span key={line}>{LINES[line]}</span>}</p>
      )}
    </div>
  )
}
