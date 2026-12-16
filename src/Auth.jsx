
import { useState } from "react";
import { supabase } from "./lib/supabase";
import SkillSwapMark from "./SkillSwapMark";

export default function Auth() {
  const [mode, setMode] = useState("signup");
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("skillswap-theme") || "light"
  );

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("skillswap-theme", next);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: name.trim(),
              grade: grade.trim()
            }
          }
        });

        if (error) throw error;

        setMessage(
          data.session
            ? "Account created. You’re signed in!"
            : "Account created, but this project still requires email confirmation. Turn off email confirmations in Supabase Auth settings to sign in right away."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        setMessage("Login successful!");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`auth-page auth-${theme}`}>
      <button className="auth-theme-toggle" onClick={toggleTheme}>
        {theme === "light" ? "☾ Dark mode" : "☀ Light mode"}
      </button>

      <section className="auth-story" aria-label="About SkillSwap">
        <span className="auth-story-kicker">THE SKILLSWAP DECK</span>
        <h1>Trade a skill.<br /><em>Find your next move.</em></h1>
        <p>Share what you know, learn from someone new, and deal yourself a better next step.</p>
        <div className="auth-story-suits" aria-hidden="true">{"\u2660  \u2665  \u2666  \u2663"}</div>
      </section>

      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-symbol"><SkillSwapMark className="skill-swap-mark" /></div>
          <span>SkillSwap<span>.</span></span>
        </div>

        <div className="auth-eyebrow">
          YOUR SCHOOL. YOUR COMMUNITY.
        </div>

        <h2>
          {mode === "signup"
            ? "Create your account."
            : "Welcome back."}
        </h2>

        <p className="auth-subtitle">
          {mode === "signup"
            ? "A place to exchange knowledge and discover new skills."
            : "Pick up where your learning journey left off."}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <>
              <label>Full name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your full name"
                maxLength={80}
                required
              />

              <label>Grade</label>
              <input
                value={grade}
                onChange={e => setGrade(e.target.value)}
                placeholder="e.g. 11"
                maxLength={20}
              />
            </>
          )}

          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            minLength={8}
            required
          />

          <button className="primary-button" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "signup"
                ? "Create account →"
                : "Log in →"}
          </button>
        </form>

        {message && (
          <div className="auth-feedback">{message}</div>
        )}

        <div className="auth-switch">
          <span>
            {mode === "signup"
              ? "Already have an account?"
              : "New to SkillSwap?"}
          </span>

          <button
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {mode === "signup" ? "Log in" : "Create account"}
          </button>
        </div>

        <div className="auth-footer">
          Made for students, powered by shared knowledge.
        </div>
      </div>
    </div>
  );
}
