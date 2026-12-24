import { useStore } from '../context/StoreContext.jsx'

export function HelpPage() {
  const { settings } = useStore()

  return (
    <div className="container section" style={{ maxWidth: 840 }}>
      <h1>Delivery, cancellation &amp; help</h1>
      <p className="section-sub" style={{ marginBottom: 28 }}>
        Everything you need to know about Cash on Delivery orders from Get Mango.
      </p>

      <div className="panel" style={{ marginBottom: 20 }}>
        <h2>Delivery coverage &amp; fees</h2>
        <p style={{ color: 'var(--muted)', whiteSpace: 'pre-line' }}>
          {settings.delivery_info ||
            'Enter your 6-digit PIN code during checkout to verify whether delivery is available and see the delivery fee. Orders outside listed PIN codes cannot be submitted online.'}
        </p>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <h2>Cancellation policy</h2>
        <p style={{ color: 'var(--muted)', whiteSpace: 'pre-line' }}>
          {settings.cancellation_policy ||
            'You can cancel an order directly from My Orders while it is awaiting our confirmation call. Once confirmed by phone, please contact our team before dispatch if anything changes.'}
        </p>
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <h2>Privacy</h2>
        <p style={{ color: 'var(--muted)', whiteSpace: 'pre-line' }}>
          {settings.privacy_policy ||
            'Your email address is used for your account and order history. Your name, mobile number, and delivery address are used only to confirm and deliver your Cash on Delivery order.'}
        </p>
      </div>

      {settings.has_contact_details ? (
        <div className="panel" style={{ marginBottom: 20 }}>
          <h2>Contact Get Mango</h2>
          {settings.support_phone ? (
            <p>
              Phone:{' '}
              <a href={`tel:${settings.support_phone.replace(/\s+/g, '')}`}>{settings.support_phone}</a>
            </p>
          ) : null}
          {settings.support_email ? (
            <p>
              Email: <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a>
            </p>
          ) : null}
          {settings.instagram_url ? (
            <p>
              Instagram:{' '}
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                {settings.instagram_display_name || 'Get Mango'}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      {settings.faqs?.length ? (
        <section style={{ marginTop: 28 }}>
          <h2>Frequently asked questions</h2>
          <div className="faq-list">
            {settings.faqs.map((faq) => (
              <details key={faq.id} className="faq-item">
                <summary>{faq.question}</summary>
                <div className="faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
