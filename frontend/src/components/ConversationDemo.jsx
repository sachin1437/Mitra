import { useState } from 'react'

const CHATS = [
  { label: 'Exam week', lines: [
    ['you', "3 exams in 5 days and i can't even open the book"],
    ['mitra', "ugh. is it that there's too much to start, or are you just running on empty?"],
    ['you', 'running on empty tbh'],
    ['mitra', 'then maybe tonight is for sleep, and tomorrow is for one chapter. just one. worth a shot, or does even that feel like a lot?'],
  ] },
  { label: 'Lonely in the hostel', lines: [
    ['you', 'hostel is full of people and i still feel alone'],
    ['mitra', "honestly, feeling alone in a crowd is way more common than people admit. it doesn't mean something's wrong with you."],
    ['you', 'everyone already has their group'],
    ['mitra', 'were they a group before you got there, or did it happen while you were busy surviving first sem?'],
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

export default function ConversationDemo() {
  const [active, setActive] = useState(0)

  return (
    <section id="main" className="section demo wrap">
      <div className="demo-intro">
        <h2>Pick a night. See how it feels.</h2>
        <p>Mitra texts like a friend: short, warm, and in whatever mix of English and Hindi you use.</p>
        <div className="demo-picks" role="group" aria-label="Choose a sample conversation">
          {CHATS.map((chat, index) => (
            <button key={chat.label} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>{chat.label}</button>
          ))}
        </div>
      </div>
      <figure className="chat">
        {/* All four are stacked in one cell, so the page never jumps when you switch. */}
        <div className="chat-stack" aria-live="polite">
          {CHATS.map((chat, index) => (
            <ol key={chat.label} data-active={index === active || undefined} aria-hidden={index !== active}>
              {chat.lines.map(([who, text], i) => (
                <li key={text} className={`bubble from-${who}`} style={{ '--i': i }}>
                  <span className="sr-only">{who === 'you' ? 'You: ' : 'Mitra: '}</span>{text}
                </li>
              ))}
            </ol>
          ))}
        </div>
        <figcaption>Sample conversations, written to show the tone.</figcaption>
      </figure>
    </section>
  )
}
