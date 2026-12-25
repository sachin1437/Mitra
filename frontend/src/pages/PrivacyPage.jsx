import { usePageTitle } from './usePageTitle'

export default function PrivacyPage() {
  usePageTitle('Privacy policy')
  return (
    <article className="wrap legal">
      <h1>Privacy policy</h1>
      <p className="lead">Your conversations are yours. This page explains what we keep, what we don’t, and who else is involved.</p>

      <h2>1. What we collect</h2>
      <ul>
        <li><strong>Your account:</strong> the email address you sign up with. Passwords are handled by Firebase Authentication, a Google service, and we never see them.</li>
        <li><strong>Saved chats:</strong> the messages in them, encrypted, and the times they were created and updated.</li>
        <li><strong>Basic usage signals:</strong> events such as opening the app or sending a message, with a random device and session number and your time zone. These never include what you say.</li>
        <li><strong>Feedback:</strong> anything you choose to send us, linked to your account.</li>
      </ul>
      <p>Incognito chats are never written to our database.</p>

      <h2>2. How your messages are used</h2>
      <p>To write a reply, the recent part of your conversation is sent through our server to a third-party AI provider over an encrypted connection. This applies to incognito chats too. Our server doesn’t store or log what you say.</p>
      <p>We don’t sell, rent or trade your personal information or conversations.</p>

      <h2>3. How saved chats are protected</h2>
      <p>Messages are encrypted on your device with AES-256-GCM before they are stored. Your key is derived on our server and given to your device only after you log in. Because our server can derive that key, this is not end-to-end encryption.</p>

      <h2>4. Your choices</h2>
      <p>You can delete any chat, or all of them, from inside the app. Deleting removes them from our database. To have your account itself deleted, contact us at the address below.</p>

      <h2>5. Changes to this policy</h2>
      <p>If our practices change, we’ll update this page.</p>

      <p className="legal-contact">Questions? Write to <a href="mailto:privacy@mitra.ai">privacy@mitra.ai</a>.</p>
    </article>
  )
}
