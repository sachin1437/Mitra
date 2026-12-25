import { Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import ConversationDemo from '@/components/ConversationDemo'
import DownloadButton from '@/components/DownloadButton'
import PrivacyDemo from '@/components/PrivacyDemo'
import Robot from '@/robot/Robot'
import { APK, HELPLINE } from '@/site'
import { usePageTitle } from './usePageTitle'

const TRAITS = [
  ['Always there', "2am or 2pm. No appointment, and no explaining yourself twice."],
  ['No judgment', "Say the messy, half-formed thing. There's no face to read and no friendship to protect afterwards."],
  ['Speaks like you', 'English, Hindi, or the mix you actually text in. Never therapy-speak.'],
  ['Listens first', 'It asks about your life before it offers advice, and gives advice when you ask for it.'],
]

const QUESTIONS = [
  ['Is Mitra a therapist?', "No. Mitra is an AI friend to talk to. It can't diagnose or treat anything, and it will point you to real people when something sounds serious."],
  ['Can the Mitra team read my chats?', "Saved messages reach our database already encrypted, so looking in the database shows only scrambled text. It isn't end-to-end encryption, though: your key is created on our server when you log in, and each message is processed by an AI provider to write the reply."],
  ['What happens when I delete a chat?', 'It is removed from our database, not hidden or archived. You can also delete every chat at once.'],
  ['Why does Android warn me when I install it?', 'Android shows that message for any app installed from outside the Play Store. Mitra is still in beta, so for now it is downloaded from this site.'],
  ['Is there an iPhone app?', 'Not yet. The beta is Android only.'],
]

export default function Home() {
  usePageTitle()

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>A friend who never forgets to keep your secret.</h1>
            <p>Mitra is an AI companion for the moments people usually face alone, starting with India’s college students.</p>
            <div className="hero-actions">
              <DownloadButton />
              <a className="text-link" href="#main">See how it talks</a>
            </div>
            <p className="fine">Version {APK.version}, {APK.size}</p>
          </div>
          <div className="hero-stage"><Robot talks priority /></div>
        </div>
      </section>

      <ConversationDemo />

      <section id="about" className="band">
        <div className="wrap">
          <h2>Most people don’t tell anyone. That’s the actual problem.</h2>
          <div className="band-copy">
            <p>Between pressure, family expectations and the stigma around therapy, most people don’t reach out until things are already bad.</p>
            <p>Mitra isn’t trying to replace a therapist, a friend or your family. It’s for the gap before any of them are reachable.</p>
          </div>
        </div>
      </section>

      <section className="section wrap traits">
        <div className="traits-quote">
          <p className="said said-other"><span>Most assistants</span>“How can I help you today?”</p>
          <h2 className="said"><span>Mitra</span>“You can start wherever you want.”</h2>
        </div>
        <dl>
          {TRAITS.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>

      <PrivacyDemo />

      <section id="safety" className="section wrap safety">
        <div>
          <h2>Mitra knows what it isn’t.</h2>
          <p>It’s not a replacement for professional care. Every message is checked for signs of real danger, and when it finds them, Mitra steers you gently to {HELPLINE.name}, India’s national mental health helpline.</p>
          <p>You don’t need the app to call. It’s free, and open day and night.</p>
        </div>
        <a className="helpline" href={`tel:${HELPLINE.number}`}>
          <strong>{HELPLINE.number}</strong>
          <span><Phone size={20} aria-hidden="true" /> Call {HELPLINE.name}</span>
        </a>
      </section>

      <section id="technology" className="section wrap path">
        <h2>What happens when you press send</h2>
        <ol>
          <li><h3>A safety check</h3><p>Your words are checked for signs of crisis first, before any AI is involved.</p></li>
          <li><h3>A reply is written</h3><p>The recent part of the chat goes to the AI, so the answer fits what you said.</p></li>
          <li><h3>It’s locked away, or forgotten</h3><p>Saved chats are encrypted and stored in your account. Incognito chats aren’t stored.</p></li>
        </ol>
      </section>

      <section id="install" className="section install">
        <div className="wrap install-grid">
          <h2>On your phone in three steps</h2>
          <ol>
            <li><h3>Download the app</h3><p>Open this page on your Android phone and tap download. It’s {APK.size}.</p></li>
            <li><h3>Allow the install</h3><p>Android will ask if you trust your browser to install apps. You can switch this off again afterwards.</p></li>
            <li><h3>Say anything</h3><p>Sign up with an email, then start wherever you want.</p></li>
          </ol>
          <DownloadButton />
        </div>
      </section>

      <section id="questions" className="section wrap questions">
        <h2>Fair questions</h2>
        <div>
          {QUESTIONS.map(([question, answer]) => (
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          ))}
          <p className="fine">The details are in the <Link to="/privacy">privacy policy</Link>.</p>
        </div>
      </section>

      <section className="closing">
        <div className="wrap closing-grid">
          <div className="closing-stage"><Robot /></div>
          <div>
            <h2><span lang="hi">मित्र</span> means friend.</h2>
            <p>Today, Mitra lives on your phone. Where it goes next is well beyond a chatbot.</p>
            <DownloadButton />
          </div>
        </div>
      </section>
    </>
  )
}
