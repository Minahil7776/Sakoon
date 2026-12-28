import Link from "next/link";

export default function AuthShell({ children }) {
  return (
    <main className="shell auth-shell">
      <aside className="panel auth-panel" aria-hidden="false">
        
        <Link href="/" className="brand">
          <img className="brand-icon" src="/sakoon_logo.jfif" alt="Sakoon logo" aria-hidden="true" />
          Sakoon
        </Link>

        <svg className="auth-wave" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 68C180 120 316 10 504 42c188 32 284 92 468 72 184-20 240-106 468-54v80H0V68Z" fill="currentColor" />
        </svg>
        <svg className="auth-wave-desktop" viewBox="0 0 160 1440" preserveAspectRatio="none" aria-hidden="true">
          <path d="M108 0C130 150 44 230 62 400c16 150 60 260 60 420 0 170-84 370-48 620H160V0Z" fill="currentColor" />
        </svg>

        <div className="orb-wrap">
          <div className="orb" role="img" aria-label="A slow breathing circle" />
          <div className="auth-panel-copy">
            <h2 className="auth-title">A calmer space to begin</h2>
            <p className="orb-hint">Take a slow breath. You’re in the right place.</p>
          </div>
        </div>

        <p className="panel-line">
          Private sessions with verified psychologists, from wherever you feel safe.
        </p>
      </aside>

      <section className="content auth-content">
        <div className="card auth-card">{children}</div>
        <p className="emergency">
          Sakoon doesn’t replace emergency care. If you’re in immediate danger, call your local emergency number.
        </p>
      </section>
    </main>
  );
}
