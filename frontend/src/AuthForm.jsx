import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

export default function AuthForm({ isSignup }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const params = new URLSearchParams(window.location.search);
  const action = isSignup ? "Sign Up" : "Log In";
  const pending = isSignup ? "Creating account…" : "Logging in…";

  useEffect(() => {
    document.title = `${action} | Sweety`;
  }, [action]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (isSignup && !fields.name.trim()) return setError("Please enter your name.");
    if (!fields.password.trim()) return setError("Please enter your password.");

    setError("");
    setLoading(true);
    try {
      const response = await fetch(isSignup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      // Registration creates the account. Only login returns a token.
      if (isSignup) {
        window.location.replace("/login?registered");
      } else {
        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("name", data.user.name);
        window.location.replace("/dashboard");
      }
    } catch {
      setError("Couldn’t reach Sweety. Please try again in a moment.");
      setLoading(false);
    }
  }

  return (
    <section className="auth-panel">
      <h1>{isSignup ? <>Join <em>Sweety.</em></> : <>Welcome <em>back.</em></>}</h1>
      {isSignup ? (
        <p>Create an account to start tracking your blood sugar.</p>
      ) : params.has("registered") ? (
        <p role="status">Account created! Log in to get started.</p>
      ) : params.has("expired") ? (
        <p role="status">Your session expired. Please log in again.</p>
      ) : (
        <p>Log in to your Sweety account.</p>
      )}

      <form onSubmit={handleSubmit} onChange={() => setError("")}>
        {isSignup && (
          <div>
            <label htmlFor="name">Name</label>
            <div className="auth-field">
              <UserRound size={18} />
              <input id="name" name="name" placeholder="Your name" autoComplete="name"
                maxLength={100} required />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="email">Email address</label>
          <div className="auth-field">
            <Mail size={18} />
            <input id="email" name="email" type="email" placeholder="you@example.com" pattern=".+@.+\..+"
              autoComplete="email" maxLength={255} required />
          </div>
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <div className="auth-field">
            <LockKeyhole size={18} />
            <input id="password" name="password" type={showPassword ? "text" : "password"}
              placeholder={isSignup ? "At least 8 characters" : "Your password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 8 : undefined} required />
            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="cta-primary" type="submit" disabled={loading}>
          {loading ? pending : action}
          <ArrowRight size={18} />
        </button>
      </form>

      <p className="auth-switch">
        {isSignup ? "Already have an account? " : "New to Sweety? "}
        <a href={isSignup ? "/login" : "/signup"}>{isSignup ? "Log In" : "Sign Up"}</a>
      </p>
    </section>
  );
}
