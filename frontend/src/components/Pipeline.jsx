import { LockKeyhole, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react'

const STEPS = [
  [MessageCircle, 'You press send', 'Your message leaves over a secure connection.'],
  [ShieldCheck, 'Safety looks first', 'It’s checked for signs of crisis before any AI is involved.'],
  [Sparkles, 'Mitra replies', 'The AI reads the recent part of the chat, so the answer fits what you said.'],
  [LockKeyhole, 'Locked, or forgotten', 'Saved chats are stored encrypted. Incognito chats aren’t stored at all.'],
]

export default function Pipeline() {
  return (
    <section id="technology" className="section wrap">
      <div className="heading">
        <h2>What happens when you press send</h2>
      </div>
      <ol className="pipeline">
        {STEPS.map(([Icon, title, text], index) => (
          <li key={title} style={{ '--i': index }}>
            <span className="node"><Icon size={28} aria-hidden="true" /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
