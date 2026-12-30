import { Ghost, Smartphone } from 'lucide-react'
import { HELPLINE } from '@/site'

const BARS = [22, 46, 70, 38, 88, 56, 100, 64, 34, 78, 92, 48, 72, 30, 60, 84, 42, 66, 26, 50, 74, 36, 18]

function Tile({ name, title, text, children }) {
  return (
    <article className={`tile tile-${name}`}>
      <div className="tile-art" aria-hidden="true">{children}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  )
}

export default function Bento() {
  return (
    <section id="features" className="section wrap">
      <div className="heading">
        <h2>Intelligence that feels like company.</h2>
        <p>Most assistants ask how they can help. Mitra lets you start wherever you want.</p>
      </div>
      <div className="bento">
        <Tile name="language" title="Speaks the way you text" text="English, Hindi, or the mix in between. It follows your lead and never slips into therapy-speak.">
          <span>today was a lot</span>
          <span>aaj ka din bhaari tha</span>
          <span>aaj ka din was a lot yaar</span>
        </Tile>
        <Tile name="voice" title="Just say it" text="Too tired to type? Speak, watch your words appear, and it sends when you stop.">
          {BARS.map((height, index) => <i key={index} style={{ '--h': `${height}%`, '--i': index }} />)}
        </Tile>
        <Tile name="incognito" title="Incognito" text="Some nights shouldn’t leave a trace. These chats are never stored.">
          <Ghost /><Ghost /><Ghost />
        </Tile>
        <Tile name="memory" title="Picks up where you left off" text="Saved chats follow your account to a new phone, so you don’t explain yourself twice.">
          <Smartphone /><i /><Smartphone />
        </Tile>
        <Tile name="safety" title="Notices when it’s serious" text={`Every message is checked for signs of crisis, with a direct path to ${HELPLINE.name}.`}>
          <i /><i /><i /><b>{HELPLINE.number}</b>
        </Tile>
      </div>
    </section>
  )
}
