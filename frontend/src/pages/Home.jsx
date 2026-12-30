import { Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import Aurora from '@/components/Aurora'
import Bento from '@/components/Bento'
import Console from '@/components/Console'
import DownloadButton from '@/components/DownloadButton'
import Pipeline from '@/components/Pipeline'
import PrivacyDemo from '@/components/PrivacyDemo'
import Robot from '@/robot/Robot'
import { APK, HELPLINE } from '@/site'
import { usePageTitle } from './usePageTitle'

const FACTS = [
  ['AES-256', 'encryption for saved chats'],
  ['0', 'incognito messages stored'],
  ['2am', 'or 2pm, it’s always there'],
  ['Hinglish', 'and English, mixed freely'],
]

const PROBLEM = 'Most people don’t tell anyone. Not until things are already bad. Mitra is for the gap before a therapist, a friend or your family is reachable.'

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
        <Aurora />
        <div className="wrap hero-copy">
          <h1>A friend who never forgets to keep your secret.</h1>
          <p>Mitra is an AI companion for the moments people usually face alone, starting with India’s college students.</p>
          <div className="hero-actions">
            <DownloadButton />
            <a className="button button-glass" href="#features">See what it does</a>
          </div>
          <p className="fine">Version {APK.version}, {APK.size}</p>
        </div>
        <Console />
      </section>

      <dl className="wrap facts-row">
        {FACTS.map(([value, label]) => <div key={label}><dt>{value}</dt><dd>{label}</dd></div>)}
      </dl>

      <section id="about" className="wrap problem">
        <h2>{PROBLEM.split(' ').map((word, index) => <span key={index}>{word} </span>)}</h2>
      </section>

      <Bento />
      <PrivacyDemo />
      <Pipeline />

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
        <Aurora />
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
