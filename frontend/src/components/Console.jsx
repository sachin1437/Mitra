import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Mic } from 'lucide-react'
import Robot from '@/robot/Robot'

const CHATS = [
  { label: 'Exam week', lines: [
    ['you', "3 exams in 5 days and i can't even open the book"],
    ['mitra', "ugh. is it that there's too much to start, or are you just running on empty?"],
    ['you', 'running on empty tbh'],
    ['mitra', 'then maybe tonight is for sleep, and tomorrow is for one chapter. just one. worth a shot?'],
  ] },
  { label: 'Lonely in the hostel', lines: [
    ['you', 'hostel is full of people and i still feel alone'],
    ['mitra', "honestly, feeling alone in a crowd is way more common than people admit. it doesn't mean something's wrong with you."],
    ['you', 'everyone already has their group'],
    ['mitra', 'were they a group before you got there, or did it happen while you were surviving first sem?'],
  ] },
  { label: 'Ghar ki baat', lines: [
    ['you', 'ghar pe sab sirf marks puchte hain'],
    ['mitra', 'aur tum kaise ho, ye koi nahi puchta. thaka dene wali baat hai.'],
    ['you', 'exactly'],
    ['mitra', 'toh main puch leti hoon. marks chhodo, aaj ka din kaisa tha?'],
  ] },
  { label: 'No reason at all', lines: [
    ['you', "i don't really know why i feel like talking today"],
    ['mitra', "you don't have to know why. start wherever."],
    ['you', "it's just been one of those weeks where everything's a bit much"],
    ['mitra', 'everything as in ten small things, or one big thing hiding behind them?'],
  ] },
]

const EMPTY = { done: [], draft: '', reply: null }

/** Plays a sample chat the way the app shows it: you type, Mitra thinks, the reply streams in. */
async function play(lines, show, signal) {
  const wait = (ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
  })
  const done = []
  for (const line of lines) {
    const [who, text] = line
    if (who === 'you') {
      for (let end = 2; end < text.length + 2; end += 2) {
        show({ done: [...done], draft: text.slice(0, end), reply: null })
        await wait(38)
      }
      await wait(320)
    } else {
      show({ done: [...done], draft: '', reply: '' })
      await wait(950)
      window.dispatchEvent(new Event('mitra:reply'))
      const words = text.split(' ')
      for (let end = 1; end <= words.length; end += 1) {
        show({ done: [...done], draft: '', reply: words.slice(0, end).join(' ') })
        await wait(75)
      }
    }
    done.push(line)
    show({ done: [...done], draft: '', reply: null })
    await wait(who === 'you' ? 350 : 1100)
  }
}

export default function Console() {
  // `run` changes on every pick, so choosing the same chat again replays it.
  const [pick, setPick] = useState({ index: 0, run: 0 })
  const [view, setView] = useState(EMPTY)
  const [seen, setSeen] = useState(false)
  const logRef = useRef(null)
  const chat = CHATS[pick.index]
  const choose = (index) => setPick(({ run }) => ({ index, run: run + 1 }))

  // Wait until the chat is on screen, so nobody scrolls into the middle of it.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); observer.disconnect() }
    }, { rootMargin: '0px 0px -30% 0px' })
    observer.observe(logRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return undefined
    const { lines } = CHATS[pick.index]
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setView({ ...EMPTY, done: lines })
      return undefined
    }
    const abort = new AbortController()
    setView(EMPTY)
    play(lines, setView, abort.signal).catch(() => {})
    return () => abort.abort()
  }, [pick, seen])

  useEffect(() => { logRef.current.scrollTop = logRef.current.scrollHeight }, [view])

  return (
    <div className="stage" id="main">
      <Robot priority onTap={() => { setSeen(true); choose((pick.index + 1) % CHATS.length) }} />

      <figure className="console glass">
        <div className="console-log" ref={logRef} aria-hidden="true">
          <div className="console-lines">
            {view.done.map(([who, text]) => <p key={text} className={`bubble from-${who}`}>{text}</p>)}
            {view.reply !== null && (
              <p className="bubble from-mitra">{view.reply || <span className="dots"><i /><i /><i /></span>}</p>
            )}
          </div>
        </div>
        <div className="sr-only" aria-live="polite">
          {chat.lines.map(([who, text]) => <p key={text}>{who === 'you' ? 'You: ' : 'Mitra: '}{text}</p>)}
        </div>
        <div className="console-input" aria-hidden="true">
          <span className={view.draft ? 'draft' : undefined}>{view.draft || "type whatever's on your mind..."}</span>
          <Mic size={20} />
          <b data-ready={view.draft ? '' : undefined}><ArrowUp size={20} /></b>
        </div>
        <figcaption>
          <span>Play a sample</span>
          {CHATS.map(({ label }, index) => (
            <button key={label} type="button" aria-pressed={index === pick.index} onClick={() => { setSeen(true); choose(index) }}>{label}</button>
          ))}
        </figcaption>
      </figure>
    </div>
  )
}
