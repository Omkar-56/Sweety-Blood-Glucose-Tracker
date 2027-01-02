import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, LogOut } from "lucide-react";
import AuthForm from "./AuthForm";
import Dashboard from "./Dashboard";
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
      {loggedIn ? (
        <div className="hero-actions">
          <a className="cta-primary" href="/dashboard">My readings <ArrowRight size={18} /></a>
        </div>
      ) : (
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
  const isDashboard = path === "/dashboard";
  const [loggedIn, setLoggedIn] = useState(false);

  function logOut() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("name");
    window.location.replace("/");
  }

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (isDashboard) {
      if (!token) window.location.replace("/login");
      return;
    }
    if (!token || isAuthPage) return;

    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(response => {
        if (response.ok) setLoggedIn(true);
        if (response.status === 401) logOut();
      })
      .catch(() => setLoggedIn(false));
  }, [isAuthPage, isDashboard]);

  if (isDashboard) {
    if (!sessionStorage.getItem("token")) return null;
    const name = sessionStorage.getItem("name");
    return (
      <main className="dashboard-page">
        <header className="site-header">
          <Logo />
          <div className="dashboard-account">
            {name && <span className="account-name"><b>{name[0]}</b><span>{name}</span></span>}
            <button className="header-login" onClick={logOut}><LogOut size={17} /> Log out</button>
          </div>
        </header>
        <Dashboard />
      </main>
    );
  }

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
