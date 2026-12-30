import { useEffect, useState } from 'react'

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes))

/** Same cipher and layout the app uses (AES-256-GCM, nonce first), with a throwaway key. */
async function encrypt(text, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text))
  return toBase64(new Uint8Array([...iv, ...new Uint8Array(sealed)]))
}

export default function PrivacyDemo() {
  const [text, setText] = useState("I told everyone I'm fine. I'm not.")
  const [incognito, setIncognito] = useState(false)
  const [key, setKey] = useState(null)
  const [sealed, setSealed] = useState('')

  useEffect(() => {
    // crypto.subtle only exists on https and localhost.
    crypto.subtle?.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']).then(setKey)
  }, [])

  useEffect(() => {
    let current = true
    if (key && text) encrypt(text, key).then((value) => { if (current) setSealed(value) })
    return () => { current = false }
  }, [key, text])

  let stored = <code>{sealed}</code>
  if (incognito) stored = <p>Nothing. This chat was never written down.</p>
  else if (!text) stored = <p>Type something to see it scrambled.</p>

  return (
    <section id="privacy" className="section privacy">
      <div className="wrap">
        <div className="privacy-intro">
          <h2>See what we keep.</h2>
          <p>Saved messages are encrypted on your device before they reach our database. Type something and watch. This demo runs in your browser and sends nothing.</p>
        </div>
        <div className="vault">
          <div className="vault-side">
            <label htmlFor="vault-text">What you write</label>
            <textarea id="vault-text" rows="4" maxLength="140" value={text} onChange={(event) => setText(event.target.value)} />
            <div className="vault-mode" role="group" aria-label="Chat type">
              <button type="button" aria-pressed={!incognito} onClick={() => setIncognito(false)}>Saved chat</button>
              <button type="button" aria-pressed={incognito} onClick={() => setIncognito(true)}>Incognito</button>
            </div>
          </div>
          <div className="vault-side vault-stored">
            <h3>What our database holds</h3>
            {stored}
          </div>
        </div>
        <dl className="facts">
          <div><dt>Saved chats</dt><dd>Follow your account to a new phone. Delete one, or all of them, whenever you like.</dd></div>
          <div><dt>Incognito chats</dt><dd>Live only on your screen and disappear when you leave them.</dd></div>
          <div><dt>Writing a reply</dt><dd>Either way, your message goes to an AI provider over a secure connection so Mitra can answer.</dd></div>
        </dl>
      </div>
    </section>
  )
}
