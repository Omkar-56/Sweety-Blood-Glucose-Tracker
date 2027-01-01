import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, LogOut } from "lucide-react";
import AuthForm from "./AuthForm";
import ReadingPreview from "./ReadingPreview";

function Logo() {
  return (
    <a className="wordmark" href="/" aria-label="Sweety home">
      <img className="brand-mark" src="/sweety.svg" alt="" />
      <span>Sweety<span className="wordmark-dot">.</span></span>
    </a>
  );
}

function Home({ loggedIn }) {
  return (
    <section className="hero-copy">
      <h1>Your numbers,<br />in a <em>kinder light.</em></h1>
      <p className="hero-description">
        A gentle place to log daily blood sugar readings, notice your patterns,
        and follow your progress — day by day, month by month.
      </p>
      {!loggedIn && (
        <div className="hero-actions">
          <a className="cta-primary" href="/signup">
            Get Started <ArrowRight size={18} strokeWidth={2.2} />
          </a>
          <a className="cta-secondary" href="/login">Log In <ArrowUpRight size={16} /></a>
        </div>
      )}
      <div className="hero-footnote">
        <span className="footnote-icon"><Check size={13} strokeWidth={2.7} /></span>
        {loggedIn ? "You’re logged in to Sweety." : "Made for real life, one reading at a time"}
      </div>
    </section>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, "");
  const isAuthPage = path === "/login" || path === "/signup";
  const [loggedIn, setLoggedIn] = useState(false);

  function logOut() {
    sessionStorage.removeItem("token");
    setLoggedIn(false);
  }

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (!token || isAuthPage) return;

    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(response => {
        if (response.ok) setLoggedIn(true);
        if (response.status === 401) logOut();
      })
      .catch(() => setLoggedIn(false));
  }, [isAuthPage]);

  return (
    <main className={isAuthPage ? "sweety-page auth-page" : "sweety-page"}>
      <header className="site-header">
        <Logo />
        {isAuthPage ? (
          <a className="header-login" href="/"><ArrowLeft size={16} /> Back to home</a>
        ) : loggedIn ? (
          <button className="header-login" onClick={logOut}>Log Out <LogOut size={16} /></button>
        ) : (
          <a className="header-login" href="/login">Log In <ArrowUpRight size={15} /></a>
        )}
      </header>

      <div className="hero-layout">
        {isAuthPage ? <AuthForm isSignup={path === "/signup"} /> : <Home loggedIn={loggedIn} />}
        <ReadingPreview />
      </div>
    </main>
  );
}
