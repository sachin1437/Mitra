import { usePageTitle } from './usePageTitle'

export default function TermsPage() {
  usePageTitle('Terms of service')
  return (
    <article className="wrap legal">
      <h1>Terms of service</h1>
      <p className="lead">Welcome to Mitra. These Terms of Service outline the rules and regulations for the use of our application and services.</p>

      <h2>1. Acceptance of terms</h2>
      <p>By accessing or using the Mitra app, you agree to be bound by these Terms. If you disagree with any part of the terms, then you may not access the service.</p>

      <h2>2. User responsibilities</h2>
      <p>You are responsible for safeguarding the password that you use to access the service and for any activities or actions under your password. You agree not to disclose your password to any third party.</p>
      <p>You may not use the service for any illegal or unauthorized purpose nor may you, in the use of the service, violate any laws in your jurisdiction.</p>

      <h2>3. Intellectual property</h2>
      <p>The service and its original content, features, and functionality are and will remain the exclusive property of Mitra AI and its licensors. The service is protected by copyright, trademark, and other laws of both the United States and foreign countries.</p>

      <h2>4. Termination</h2>
      <p>We may terminate or suspend access to our service immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>

      <h2>5. Limitation of liability</h2>
      <p>In no event shall Mitra AI, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the service.</p>

      <p className="legal-contact">Questions about these Terms? Write to <a href="mailto:legal@mitra.ai">legal@mitra.ai</a>.</p>
    </article>
  )
}
