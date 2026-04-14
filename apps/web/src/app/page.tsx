import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="layout" style={{ gridTemplateColumns: '1fr', maxWidth: 1040 }}>
      <div className="glass" style={{ padding: '1.1rem', borderRadius: 24 }}>
        <div className="topbar glass">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span>EXP</span>
          </div>
          <Link className="btn" href="/login">
            Sign in
          </Link>
        </div>
        <div style={{ padding: '0.8rem 0.5rem 0.35rem' }}>
          <div className="kicker">Aurora Glass · Employee-first</div>
          <h1 className="h1" style={{ marginTop: '0.75rem' }}>
            Employee-first HR, daily.
          </h1>
          <p className="subtle" style={{ maxWidth: '62ch', marginTop: '0.65rem' }}>
            Demo shell for the modular monolith API: sign in to open your personalized dashboard,
            digital 201 file, attendance, and the new leave workflow.
          </p>
          <div className="grid grid-2" style={{ marginTop: '1rem' }}>
            <div className="card">
              <div className="card-header">
                <strong>What’s included</strong>
                <span className="badge">v0.1</span>
              </div>
              <ul className="subtle" style={{ margin: 0, paddingLeft: '1.1rem' }}>
                <li>Tenant-scoped auth + employee “Me” profile</li>
                <li>Attendance with offline-friendly idempotency</li>
                <li>Leave request + manager approvals</li>
              </ul>
            </div>
            <div className="card">
              <div className="card-header">
                <strong>Design direction</strong>
                <span className="badge">Aurora Glass</span>
              </div>
              <p className="subtle" style={{ margin: 0 }}>
                Dark-first, glass panels, branded accent gradients, and UI that feels modern and
                “daily-use” — not like a once-a-month HR portal.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
