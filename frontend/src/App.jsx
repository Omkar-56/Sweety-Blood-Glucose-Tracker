import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChartColumn, Check, LogOut } from "lucide-react";
import api, { clearSession } from "./api";
import { dateKey } from "./readings";
import AuthForm from "./AuthForm";
import Dashboard from "./Dashboard";
import HeroVideo from "./HeroVideo";
import Reports from "./Reports";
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
  const isPrivate = path === "/dashboard" || path === "/reports";
  const [loggedIn, setLoggedIn] = useState(false);
  const today = dateKey(new Date());
  const [date, setDate] = useState(() => {
    const day = new URLSearchParams(window.location.search).get("date");
    if (day && day >= "0001-01-01" && day <= today && dateKey(new Date(day + "T12:00:00")) === day) {
      return day;
    }
    return today;
  });

  function selectDate(day) {
    setDate(day);
    window.history.replaceState(null, "", day === today ? path : `${path}?date=${day}`);
  }

  function logOut() {
    clearSession();
    window.location.replace("/");
  }

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (isPrivate) {
      if (!token) window.location.replace("/login");
      return;
    }
    if (!token || isAuthPage) return;

    api.get("/auth/me")
      .then(() => setLoggedIn(true))
      .catch(() => setLoggedIn(false));
  }, [isAuthPage, isPrivate]);

  if (isPrivate) {
    if (!sessionStorage.getItem("token")) return null;
    const name = sessionStorage.getItem("name");
    const query = date === today ? "" : `?date=${date}`;
    const Page = path === "/reports" ? Reports : Dashboard;
    return (
      <main className="dashboard-page">
        <header className="site-header">
          <Logo />
          <nav className="journal-nav" aria-label="Main">
            <a href={`/dashboard${query}`} aria-current={path === "/dashboard" ? "page" : undefined}>
              <BookOpen size={17} /> Readings
            </a>
            <a href={`/reports${query}`} aria-current={path === "/reports" ? "page" : undefined}>
              <ChartColumn size={17} /> Reports
            </a>
          </nav>
          <div className="dashboard-account">
            {name && <span className="account-name"><b>{name[0]}</b><span>{name}</span></span>}
            <button className="header-login" aria-label="Log out" onClick={logOut}><LogOut size={17} /> <span>Log out</span></button>
          </div>
        </header>
        <Page date={date} today={today} onDateChange={selectDate} />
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
        {isAuthPage ? <ReadingPreview /> : <HeroVideo />}
      </div>
    </main>
  );
}
