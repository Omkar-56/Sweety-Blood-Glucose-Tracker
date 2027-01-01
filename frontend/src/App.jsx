import { ArrowRight, ArrowUpRight, Check, Sparkles } from "lucide-react";
import ReadingPreview from "./ReadingPreview";

function Logo() {
  return (
    <a className="wordmark" href="/" aria-label="Sweety home">
      <img className="brand-mark" src="/sweety.svg" alt="" />
      <span>Sweety<span className="wordmark-dot">.</span></span>
    </a>
  );
}

function AccessPreview({ title }) {
  return (
    <main className="access-page">
      <section className="access-card">
        <Logo />
        <h1>{title} is coming soon.</h1>
        <p>Account access isn’t part of this preview yet. You can head back to Sweety’s home page anytime.</p>
        <a className="access-home" href="/">Back to Sweety</a>
      </section>
    </main>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path === "/login") return <AccessPreview title="Log in" />;
  if (path === "/signup") return <AccessPreview title="Sign up" />;

  return (
    <main className="sweety-page">
      <div className="page-wash" aria-hidden="true" />
      <header className="site-header">
        <Logo />
        <div className="header-right">
          <span className="header-note">
            <span className="header-note-dot" /> A gentler kind of tracking
          </span>
          <a className="header-login" href="/login">Log In <ArrowUpRight size={15} /></a>
        </div>
      </header>

      <div className="hero-layout">
        <section className="hero-copy">
          <div className="eyebrow-pill">
            <span className="eyebrow-sparkle"><Sparkles size={14} /></span>
            A softer way to stay in the know
          </div>
          <h1>Your numbers,<br />in a <em>kinder light.</em></h1>
          <p className="hero-description">
            A gentle place to log daily blood sugar readings, notice your patterns,
            and follow your progress — day by day, month by month.
          </p>
          <div className="hero-actions">
            <a className="cta-primary" href="/signup">
              Get Started <ArrowRight size={18} strokeWidth={2.2} />
            </a>
            <a className="cta-secondary" href="/login">Log In <ArrowUpRight size={16} /></a>
          </div>
          <div className="hero-footnote">
            <span className="footnote-icon"><Check size={13} strokeWidth={2.7} /></span>
            Made for real life, one reading at a time
          </div>
        </section>
        <ReadingPreview />
      </div>

      <div className="page-stamp" aria-hidden="true">A LITTLE MORE EASE, EVERY DAY <span>✳</span></div>
    </main>
  );
}
