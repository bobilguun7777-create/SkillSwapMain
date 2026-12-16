
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import Auth from "./Auth";
import ScienceBackdrop from "./ScienceBackdrop";
import SkillSwapMark from "./SkillSwapMark";
import SigmaPendulum from "./SigmaPendulum";

function getNextTarget(current) {
  return (current + 1 + Math.floor(Math.random() * 2)) % 3;
}

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error);
      setSession(data?.session ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => setSession(currentSession)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="app-loading">SkillSwap<span>.</span></div>;
  }

  return session ? <Dashboard session={session} /> : <Auth />;
}

function SkillSprint() {
  const [playing, setPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [score, setScore] = useState(0);
  const [target, setTarget] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem("skillswap-sprint-best") || 0));

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => setSecondsLeft(current => Math.max(0, current - 1)), 1000);
    const finish = window.setTimeout(() => {
      setSecondsLeft(0);
      setPlaying(false);
    }, 10000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(finish);
    };
  }, [playing]);

  useEffect(() => {
    if (!playing) return undefined;
    const shuffle = window.setInterval(() => {
      setTarget(getNextTarget(target));
    }, 720);
    return () => window.clearInterval(shuffle);
  }, [playing, target]);

  function startGame() {
    setScore(0);
    setSecondsLeft(10);
    setTarget(getNextTarget(target));
    setPlaying(true);
  }

  function tapSpot(index) {
    if (!playing || index !== target) return;
    const nextScore = score + 1;
    setScore(nextScore);
    if (nextScore > best) {
      setBest(nextScore);
      localStorage.setItem("skillswap-sprint-best", String(nextScore));
    }
    setTarget(getNextTarget(target));
  }

  return (
    <section className="arcade-panel" aria-label="Skill Sprint mini-game">
      <div className="arcade-copy">
        <span className="arcade-kicker"><span className="arcade-light" /> THE SKILLSWAP ARCADE</span>
        <h2>Skill <span>Sprint!</span></h2>
        <p>Tap the glowing star before it zips to a new spot. You have 10 seconds!</p>
        <div className="arcade-scoreboard" aria-live="polite">
          <span>TIME <strong>{secondsLeft}s</strong></span>
          <span>POINTS <strong>{score}</strong></span>
          <span>PERSONAL BEST <strong>{best}</strong></span>
        </div>
        <button className="arcade-start" onClick={startGame}>
          {playing ? "Restart sprint ↻" : secondsLeft === 0 ? "Play again ↻" : "Start a sprint ▶"}
        </button>
      </div>
      <div className={`arcade-board ${playing ? "arcade-playing" : ""}`}>
        {[0, 1, 2].map(index => (
          <button
            key={index}
            type="button"
            className={`arcade-spot ${playing && target === index ? "spot-lit" : ""}`}
            onClick={() => tapSpot(index)}
            aria-label={playing && target === index ? "Tap the glowing star" : "Arcade target spot"}
            disabled={!playing}
          >
            {playing && target === index ? "✦" : "·"}
          </button>
        ))}
      </div>
      <div className="arcade-ticket" aria-hidden="true">✦</div>
    </section>
  );
}

function Dashboard({ session }) {
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("offering");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("skillswap-sidebar-collapsed") === "true"
  );
  const [theme, setTheme] = useState(
    () => localStorage.getItem("skillswap-theme") || "light"
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creditRate, setCreditRate] = useState("60");
  const [category, setCategory] = useState("Academics");
  const [level, setLevel] = useState("beginner");
  const [skillType, setSkillType] = useState("offering");
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [sessionDuration, setSessionDuration] = useState("60");
  const [sessionNote, setSessionNote] = useState("");

  const categories = [
    "Academics",
    "Programming",
    "Languages",
    "Arts & Design",
    "Music",
    "Sports",
    "Other"
  ];

  const notify = useCallback((text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  }, []);

  function changeTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("skillswap-theme", next);
  }

  const loadData = useCallback(async () => {
    const [profileResult, skillsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, grade")
        .eq("id", session.user.id)
        .single(),

      supabase
        .from("skills")
        .select(`
          id,
          title,
          description,
          category,
          skill_type,
          level,
          owner_id,
          credit_rate_per_hour,
          created_at,
          profiles(display_name)
        `)
        .order("created_at", { ascending: false })
    ]);
    const { data: sessionData, error: sessionError } = await supabase
  .from("sessions")
  .select(`
    id,
    skill_id,
    teacher_id,
    learner_id,
    scheduled_at,
    duration_minutes,
    status,
    created_at,
    skills(title, credit_rate_per_hour)
  `)
  .or(`teacher_id.eq.${session.user.id},learner_id.eq.${session.user.id}`)
  .order("created_at", { ascending: false });

if (sessionError) {
  notify(sessionError.message, "error");
} else {
  setSessions(sessionData || []);
}

    if (profileResult.error) {
      notify(profileResult.error.message, "error");
    } else {
      setProfile(profileResult.data);
    }

    if (skillsResult.error) {
      notify(skillsResult.error.message, "error");
    } else {
      setSkills(skillsResult.data || []);
    }

    setLoading(false);
  }, [notify, session.user.id]);
  async function respondToSession(sessionId, decision) {
  const { error } = await supabase.rpc("respond_to_session", {
    p_session_id: sessionId,
    p_decision: decision,
  });

  if (error) {
    notify(error.message, "error");
    return;
  }

  notify(`Request ${decision}!`, "success");
  await loadData();
}
  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      loadData();
    }, 0);

    return () => window.clearTimeout(initialLoad);
  }, [loadData]);

  async function addSkill(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("skills").insert({
      owner_id: session.user.id,
      title: title.trim(),
      description: description.trim(),
      category,
      skill_type: skillType,
      level,
      credit_rate_per_hour: Number(creditRate)
    });

    setSaving(false);

    if (error) {
      notify(error.message, "error");
      return;
    }

    setTitle("");
    setDescription("");
    setCreditRate("60");
    notify("Your skill has been published!");
    await loadData();
    setPage("My Skills");
  }
  async function requestSession(e) {
    e.preventDefault();

    if (!selectedSkill) return;

    if (selectedSkill.owner_id === session.user.id) {
      notify("You cannot request a session from your own listing.", "error");
      return;
    }

    if (!sessionDate || !sessionTime) {
      notify("Please choose a date and time.", "error");
      return;
    }

    const proposedDate = new Date(`${sessionDate}T${sessionTime}`);

    if (Number.isNaN(proposedDate.getTime()) || proposedDate <= new Date()) {
      notify("Please choose a future date and time.", "error");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data: newSession, error } = await supabase
      .from("sessions")
      .insert({
        skill_id: selectedSkill.id,
        teacher_id: selectedSkill.owner_id,
        learner_id: session.user.id,
        scheduled_at: proposedDate.toISOString(),
        duration_minutes: Number(sessionDuration),
        status: "requested"
      })
      .select("id")
      .single();

    if (error) {
      setSaving(false);
      notify(error.message, "error");
      return;
    }

    if (sessionNote.trim()) {
      const { error: messageError } = await supabase
        .from("session_messages")
        .insert({
          session_id: newSession.id,
          sender_id: session.user.id,
          message: sessionNote.trim()
        });

      if (messageError) {
        console.error("Initial session message error:", messageError);
        setSaving(false);
        setSelectedSkill(null);
        setSessionDate("");
        setSessionTime("");
        setSessionDuration("60");
        setSessionNote("");
        notify("Request sent, but your message could not be saved: " + messageError.message, "error");
        setPage("Marketplace");
        return;
      }
    }

    setSaving(false);
    setSelectedSkill(null);
    setSessionDate("");
    setSessionTime("");
    setSessionDuration("60");
    setSessionNote("");
    notify("Session request sent successfully!");
    setPage("Marketplace");
  }

  async function deleteSkill(id) {
    if (!window.confirm("Are you sure you want to delete this listing?")) {
      return;
    }

    const { error } = await supabase
      .from("skills")
      .delete()
      .eq("id", id)
      .eq("owner_id", session.user.id);

    if (error) {
      notify(error.message, "error");
    } else {
      notify("Skill listing deleted.");
      await loadData();
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) notify(error.message, "error");
  }

  const mySkills = skills.filter(
    skill => skill.owner_id === session.user.id
  );

  const offerings = skills.filter(
    skill => skill.skill_type === "offering"
  );

  const upcomingSessions = sessions
    .filter(item =>
      ["requested", "accepted"].includes(item.status) &&
      new Date(item.scheduled_at) >= new Date()
    )
    .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));

  const leaderboard = useMemo(() => {
    const scores = new Map();

    skills.filter(skill => skill.skill_type === "offering").forEach(skill => {
      const current = scores.get(skill.owner_id) || {
        id: skill.owner_id,
        name: skill.profiles?.display_name || "Student",
        count: 0,
      };
      current.count += 1;
      scores.set(skill.owner_id, current);
    });

    if (!scores.has(session.user.id)) {
      scores.set(session.user.id, {
        id: session.user.id,
        name: profile?.display_name || "Student",
        count: 0,
      });
    }

    return [...scores.values()].sort((a, b) =>
      b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [skills, session.user.id, profile?.display_name]);

  const filteredSkills = useMemo(() => {
    return skills.filter(skill => {
      const matchesSearch = [
        skill.title,
        skill.category,
        skill.profiles?.display_name || "",
        skill.description || ""
      ].join(" ").toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" || skill.category === categoryFilter;

      return (
        skill.skill_type === typeFilter &&
        matchesSearch &&
        matchesCategory
      );
    });
  }, [skills, search, categoryFilter, typeFilter]);

  function navigate(destination) {
    setPage(destination);
    setSearch("");
    setCategoryFilter("All");
    setMessage("");
  }

  function toggleSidebar() {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    localStorage.setItem("skillswap-sidebar-collapsed", String(next));
  }

  const navigation = [
    { name: "Dashboard", icon: "⌂" },
    { name: "Marketplace", icon: "⌕" },
    { name: "My Skills", icon: "◇" },
    { name: "My Sessions", icon: "◷" },
    { name: "Leaderboard", icon: "★" },
    { name: "Add Skill", icon: "+" }
  ];

  function SkillCard({ skill, own = false }) {
    return (
      <article className="skill-card">
        <div className="skill-card-top">
          <span className="category-label">{skill.category}</span>
          <span className="level-label">{skill.level}</span>
        </div>

        <div className="skill-card-icon">
          {skill.category === "Academics" ? "✳" :
           skill.category === "Programming" ? "</>" :
           skill.category === "Music" ? "♫" :
           skill.category === "Languages" ? "文" :
           skill.category === "Sports" ? "✦" : "◇"}
        </div>

        <h3>{skill.title}</h3>
        {skill.skill_type === "offering" && (
  <p>
    <strong>
      {skill.credit_rate_per_hour ?? 60} credits/hour
    </strong>
  </p>
)}
        <p className="skill-description">
          {skill.description || "Discover this student's skill."}
        </p>

        <div className="skill-card-bottom">
          <div className="teacher-info">
            <div className="mini-avatar">
              {(skill.profiles?.display_name || "S")
                .charAt(0).toUpperCase()}
            </div>
            <span>{skill.profiles?.display_name || "Student"}</span>
          </div>

          {own ? (
            <button
              className="icon-button delete-action"
              onClick={() => deleteSkill(skill.id)}
              title="Delete listing"
            >
              Delete
            </button>
          ) : (
            <button
  className="primary-button"
  onClick={() => {
    setSelectedSkill(skill);
    setPage("Request Session");
  }}
>
  Request Session →
</button>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className={`app-shell ${theme} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <ScienceBackdrop />
      <SigmaPendulum />
      <aside className="sidebar">
        <div className="sidebar-head">
          <button
            className="brand"
            type="button"
            onClick={() => navigate("Dashboard")}
            aria-label="Go to SkillSwap dashboard"
          >
            <span className="brand-symbol"><SkillSwapMark className="skill-swap-mark" /></span>
            <span>SkillSwap<span className="brand-dot">.</span></span>
          </button>
          <button
            className="sidebar-toggle"
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? "›" : "‹"}
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map(item => (
            <button
              key={item.name}
              className={`nav-link ${page === item.name ? "selected" : ""}`}
              onClick={() => navigate(item.name)}
              aria-label={item.name}
              title={sidebarCollapsed ? item.name : undefined}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
              {item.name === "Marketplace" && (
                <span className="nav-count">{offerings.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="sidebar-profile"
            type="button"
            onClick={() => navigate("Profile")}
            aria-label="Open your profile"
            title="Open your profile"
          >
            <span className="profile-avatar">
              {(profile?.display_name || "S")
                .charAt(0).toUpperCase()}
            </span>
            <div className="profile-details">
              <strong>{profile?.display_name || "Student"}</strong>
              <span>{profile?.grade ? `Grade ${profile.grade}` : "Student account"}</span>
            </div>
          </button>

          <button className="nav-link logout-link" onClick={logout} title={sidebarCollapsed ? "Sign out" : undefined}>
            <span className="nav-icon">↗</span>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{page}</strong>
          </div>

          <div className="topbar-actions">
            <button
              className="theme-button"
              onClick={changeTheme}
              title="Toggle theme"
            >
              {theme === "light" ? "☾" : "☀"}
            </button>

          </div>
        </header>

        <div className="page-container">
          {message && (
            <div className={`notice ${messageType}`}>
              <span>{messageType === "error" ? "!" : "✓"}</span>
              {message}
              <button onClick={() => setMessage("")}>×</button>
            </div>
          )}

          {loading ? (
            <div className="content-loading">Loading your workspace...</div>
          ) : (
            <>
              {page === "Dashboard" && (
                <>
                  <section className="hero-section">
                    <div className="hero-copy">
                      <span className="eyebrow">YOUR LEARNING SPACE</span>
                      <h1>
                        Knowledge is better <span>shared.</span>
                      </h1>
                      <p>
                        Welcome back, {profile?.display_name || "Student"}.
                        What will you discover today?
                      </p>

                      <button
                        className="primary-button"
                        onClick={() => navigate("Marketplace")}
                      >
                        Explore marketplace <span>→</span>
                      </button>
                    </div>

                    <div className="hero-art">
                      <div className="hero-orbit orbit-one"></div>
                      <div className="hero-orbit orbit-two"></div>
                      <div className="hero-center"><SkillSwapMark className="skill-swap-mark" /></div>
                      <span className="floating-star star-one">✳</span>
                      <span className="floating-star star-two">✦</span>
                      <span className="floating-star star-three">◇</span>
                    </div>
                  </section>

                  <section className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-icon violet">◇</div>
                      <span>Your listings</span>
                      <strong>{mySkills.length}</strong>
                      <small>Skills you've shared</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon blue">⌕</div>
                      <span>Available skills</span>
                      <strong>{offerings.length}</strong>
                      <small>Ready to explore</small>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon green">✳</div>
                      <span>Your grade</span>
                      <strong>{profile?.grade || "—"}</strong>
                      <small>Student profile</small>
                    </div>
                  </section>

                  <SkillSprint />

                  <section className="dashboard-tools" aria-label="Your next steps">
                    <article className="dashboard-panel next-up-panel">
                      <div className="dashboard-panel-heading">
                        <div>
                          <span className="eyebrow">YOUR SCHEDULE</span>
                          <h2>Coming up</h2>
                        </div>
                        <button className="text-action" onClick={() => navigate("My Sessions")}>
                          All sessions <span aria-hidden="true">→</span>
                        </button>
                      </div>

                      {upcomingSessions.length > 0 ? (
                        <div className="upcoming-list">
                          {upcomingSessions.slice(0, 2).map(item => {
                            const date = new Date(item.scheduled_at);
                            const isTeacher = item.teacher_id === session.user.id;

                            return (
                              <div className="upcoming-session" key={item.id}>
                                <div className="session-date-tile">
                                  <span>{date.toLocaleDateString(undefined, { month: "short" })}</span>
                                  <strong>{date.getDate()}</strong>
                                </div>
                                <div className="upcoming-session-info">
                                  <strong>{item.skills?.title || "Skill session"}</strong>
                                  <span>
                                    {isTeacher ? "Teaching" : "Learning"} · {date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                                  </span>
                                </div>
                                <span className={`session-pill ${item.status}`}>{item.status}</span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="upcoming-empty">
                          <span className="upcoming-empty-mark" aria-hidden="true">↗</span>
                          <div>
                            <strong>Nothing on your calendar yet.</strong>
                            <p>Find a skill you’d like to learn and send a session request.</p>
                          </div>
                          <button className="secondary-button" onClick={() => navigate("Marketplace")}>
                            Find a session
                          </button>
                        </div>
                      )}
                    </article>

                    <article className="dashboard-panel topics-panel">
                      <div className="dashboard-panel-heading">
                        <div>
                          <span className="eyebrow">START SOMEWHERE</span>
                          <h2>Explore a topic</h2>
                        </div>
                        <span className="topic-spark" aria-hidden="true">✳</span>
                      </div>
                      <p className="topics-copy">Pick an interest and see what students are sharing.</p>
                      <div className="topic-shortcuts">
                        {["Academics", "Programming", "Languages", "Arts & Design"].map((topic, index) => (
                          <button
                            key={topic}
                            className={`topic-shortcut topic-tone-${index + 1}`}
                            onClick={() => {
                              setPage("Marketplace");
                              setSearch("");
                              setCategoryFilter(topic);
                              setMessage("");
                            }}
                          >
                            <span>{topic}</span>
                            <span aria-hidden="true">↗</span>
                          </button>
                        ))}
                      </div>
                    </article>
                  </section>

                  <section className="content-section">
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">DISCOVER</span>
                        <h2>Recently shared</h2>
                        <p>See what your fellow students are teaching.</p>
                      </div>

                      <button
                        className="secondary-button"
                        onClick={() => navigate("Marketplace")}
                      >
                        View marketplace →
                      </button>
                    </div>

                    <div className="skill-grid">
                      {offerings.slice(0, 3).map(skill => (
                        <SkillCard key={skill.id} skill={skill} own={skill.owner_id === session.user.id} />
                      ))}
                    </div>

                    {offerings.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-icon">◇</div>
                        <h3>The marketplace is waiting.</h3>
                        <p>Be the first to share something you know.</p>
                        <button
                          className="primary-button"
                          onClick={() => navigate("Add Skill")}
                        >
                          Add your first skill
                        </button>
                      </div>
                    )}
                  </section>
                </>
              )}

              {page === "Marketplace" && (
                <section className="content-section page-section">
                  <div className="page-heading">
                    <span className="eyebrow">THE KNOWLEDGE EXCHANGE</span>
                    <h1>Explore the <span>marketplace.</span></h1>
                    <p>Find your next teacher. Discover your next skill.</p>
                  </div>

                  <div className="marketplace-toolbar">
                    <div className="search-box">
                      <span>⌕</span>
                      <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search skills, subjects or students..."
                      />
                    </div>

                    <select
                      value={typeFilter}
                      onChange={e => setTypeFilter(e.target.value)}
                    >
                      <option value="offering">Skills to learn</option>
                      <option value="wanting">Skills students want</option>
                    </select>
                  </div>

                  <div className="category-filters">
                    {["All", ...categories].map(item => (
                      <button
                        key={item}
                        className={categoryFilter === item ? "filter-active" : ""}
                        onClick={() => setCategoryFilter(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>

                  <div className="results-heading">
                    <strong>
                      {filteredSkills.length} results
                    </strong>
                    <span>Explore student listings</span>
                  </div>

                  <div className="skill-grid">
                    {filteredSkills.map(skill => (
                      <SkillCard key={skill.id} skill={skill} own={skill.owner_id === session.user.id} />
                    ))}
                  </div>

                  {filteredSkills.length === 0 && (
                    <div className="empty-state">
                      <div className="empty-icon">⌕</div>
                      <h3>No matches found.</h3>
                      <p>Try another search or category.</p>
                      <button
                        className="secondary-button"
                        onClick={() => {
                          setSearch("");
                          setCategoryFilter("All");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </section>
              )}

              {page === "Leaderboard" && (
                <section className="content-section page-section">
                  <div className="page-heading">
                    <span className="eyebrow">COMMUNITY SPOTLIGHT</span>
                    <h1>Skill <span>leaders.</span></h1>
                    <p>Students ranked by the number of skills they’re sharing.</p>
                  </div>

                  <div className="leaderboard-card">
                    <div className="leaderboard-heading">
                      <div>
                        <span className="eyebrow">THIS COMMUNITY</span>
                        <h2>Top skill sharers</h2>
                      </div>
                      <span className="leaderboard-count">{leaderboard.length} students</span>
                    </div>

                    <div className="leaderboard-list">
                      {leaderboard.slice(0, 10).map((student, index) => (
                        <div
                          className={`leaderboard-row ${student.id === session.user.id ? "leaderboard-you" : ""}`}
                          key={student.id}
                        >
                          <span className={`leaderboard-rank rank-${index + 1}`}>
                            {index + 1}
                          </span>
                          <span className="leaderboard-avatar">
                            {student.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="leaderboard-student">
                            <strong>{student.name}</strong>
                            {student.id === session.user.id && <small>You</small>}
                          </span>
                          <span className="leaderboard-score">
                            <strong>{student.count}</strong>
                            <small>{student.count === 1 ? "skill" : "skills"}</small>
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="leaderboard-note">Only published “Skills to learn” listings count toward this board.</p>
                  </div>
                </section>
              )}

              {page === "Profile" && (
                <section className="content-section page-section">
                  <div className="page-heading">
                    <span className="eyebrow">YOUR ACCOUNT</span>
                    <h1>Your <span>profile.</span></h1>
                    <p>Your SkillSwap account and learning activity.</p>
                  </div>

                  <div className="profile-overview">
                    <div className="profile-overview-heading">
                      <div className="profile-overview-avatar">
                        {(profile?.display_name || "S").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2>{profile?.display_name || "Student"}</h2>
                        <p>{profile?.grade ? `Grade ${profile.grade}` : "Student account"}</p>
                      </div>
                    </div>

                    <div className="profile-details-grid">
                      <div className="profile-detail">
                        <span>Email address</span>
                        <strong>{session.user.email || "Not available"}</strong>
                      </div>
                      <div className="profile-detail">
                        <span>Grade</span>
                        <strong>{profile?.grade || "Not added"}</strong>
                      </div>
                    </div>

                    <div className="profile-activity">
                      <div><strong>{mySkills.length}</strong><span>Skills shared</span></div>
                      <div><strong>{sessions.length}</strong><span>Sessions</span></div>
                      <div><strong>{offerings.length}</strong><span>Skills to learn</span></div>
                    </div>

                    <button className="secondary-button" onClick={() => navigate("Dashboard")}>
                      Back to dashboard
                    </button>
                  </div>
                </section>
              )}

              {page === "My Skills" && (
                <section className="content-section page-section">
                  <div className="page-heading">
                    <span className="eyebrow">YOUR CONTRIBUTIONS</span>
                    <h1>Your <span>skills.</span></h1>
                    <p>Manage the knowledge you share with your school.</p>
                  </div>

                  <div className="section-action">
                    <span>{mySkills.length} published listings</span>
                    <button
                      className="primary-button"
                      onClick={() => navigate("Add Skill")}
                    >
                      + Add a skill
                    </button>
                  </div>

                  <div className="skill-grid">
                    {mySkills.map(skill => (
                      <SkillCard
                        key={skill.id}
                        skill={skill}
                        own
                      />
                    ))}
                  </div>

                  {mySkills.length === 0 && (
                    <div className="empty-state">
                      <div className="empty-icon">◇</div>
                      <h3>Your knowledge belongs here.</h3>
                      <p>Publish your first skill to get started.</p>
                      <button
                        className="primary-button"
                        onClick={() => navigate("Add Skill")}
                      >
                        Create a listing
                      </button>
                    </div>
                  )}
                </section>
              )}
              {page === "My Sessions" && (
  <section className="content-section page-section">
    <div className="page-heading">
      <span className="eyebrow">YOUR EXCHANGES</span>
      <h1>My <span>sessions.</span></h1>
      <p>Manage your learning and teaching requests.</p>
    </div>

    <div className="skill-grid">
      {sessions.map(item => {
        const isTeacher = item.teacher_id === session.user.id;

        return (
          <article className="skill-card" key={item.id}>
            <span className="category-label">
              {isTeacher ? "Incoming request" : "Your request"}
            </span>

            <h3>{item.skills?.title || "Skill session"}</h3>

            <p>{new Date(item.scheduled_at).toLocaleString()}</p>
            <p>{item.duration_minutes} minutes</p>

            <strong className="listing-status">
              <strong className="listing-status">
  {item.status.toUpperCase()}
</strong>

{isTeacher && item.status === "requested" && (
  <div className="session-actions">
    <button
      className="primary-button"
      onClick={() => respondToSession(item.id, "accepted")}
    >
      Accept
    </button>

    <button
      className="secondary-button"
      onClick={() => respondToSession(item.id, "declined")}
    >
      Decline
    </button>
  </div>
)}
            </strong>
          </article>
        );
      })}
    </div>

    {sessions.length === 0 && (
      <div className="empty-state">
        <h3>No sessions yet.</h3>
        <p>Your session requests will appear here.</p>
      </div>
    )}
  </section>
)}
              {page === "Add Skill" && (
                <section className="content-section page-section">
                  <div className="page-heading">
                    <span className="eyebrow">CONTRIBUTE TO YOUR COMMUNITY</span>
                    <h1>Share what you <span>know.</span></h1>
                    <p>Every student has something worth teaching.</p>
                  </div>

                  <form className="premium-form" onSubmit={addSkill}>
                    <div className="form-intro">
                      <div className="form-icon">✳</div>
                      <div>
                        <h2>Create a listing</h2>
                        <p>Tell other students what you can offer.</p>
                      </div>
                    </div>

                    <label>Skill title</label>
                    <input
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="e.g. Calculus, Python, Guitar"
                      required
                      maxLength={80}
                    />

                    <label>Description</label>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="What can another student expect to learn?"
                      rows={4}
                      maxLength={500}
                    />{skillType === "offering" && (
  <>
    <label>Credit rate per hour</label>
    <input
      type="number"
      min="1"
      max="10000"
      value={creditRate}
      onChange={e => setCreditRate(e.target.value)}
      required
    />
    <small>
      How many Skill Credits do you charge per hour?
    </small>
  </>
)}
                    <div className="form-row">
                      <div>
                        <label>Category</label>
                        <select
                          value={category}
                          onChange={e => setCategory(e.target.value)}
                        >
                          {categories.map(item => (
                            <option key={item}>{item}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label>Experience level</label>
                        <select
                          value={level}
                          onChange={e => setLevel(e.target.value)}
                        >
                          <option value="beginner">Beginner</option>
                          <option value="intermediate">Intermediate</option>
                          <option value="advanced">Advanced</option>
                        </select>
                      </div>
                    </div>

                    <label>What are you looking to do?</label>
                    <div className="type-options">
                      <button
                        type="button"
                        className={skillType === "offering" ? "type-selected" : ""}
                        onClick={() => setSkillType("offering")}
                      >
                        <strong>Teach a skill</strong>
                        <span>Share something you know.</span>
                      </button>

                      <button
                        type="button"
                        className={skillType === "wanting" ? "type-selected" : ""}
                        onClick={() => setSkillType("wanting")}
                      >
                        <strong>Learn a skill</strong>
                        <span>Find someone who can help.</span>
                      </button>
                    </div>

                    <div className="form-footer">
                      <span>Your listing will be visible to signed-in students.</span>
                      <button
                        className="primary-button"
                        disabled={saving}
                      >
                        {saving ? "Publishing..." : "Publish listing →"}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {page === "Request Session" && selectedSkill && (
  <section className="content-section page-section">
    <div className="page-heading">
      <span className="eyebrow">START AN EXCHANGE</span>
      <h1>Request a <span>session.</span></h1>
      <p>Arrange a learning session with another student.</p>
    </div>

    <form className="premium-form" onSubmit={requestSession}>
      <div className="form-intro">
        <div className="form-icon">✳</div>
        <div>
          <h2>{selectedSkill.title}</h2>
          <p>
            {selectedSkill.credit_rate_per_hour} credits per hour
          </p>
        </div>
      </div>

      <label>Preferred date</label>
      <input
        type="date"
        value={sessionDate}
        min={new Date().toISOString().split("T")[0]}
        onChange={e => setSessionDate(e.target.value)}
        required
      />

      <label>Preferred time</label>
      <input
        type="time"
        value={sessionTime}
        onChange={e => setSessionTime(e.target.value)}
        required
      />

      <label>Session duration</label>
      <select
        value={sessionDuration}
        onChange={e => setSessionDuration(e.target.value)}
      >
        <option value="15">15 minutes</option>
        <option value="30">30 minutes</option>
        <option value="45">45 minutes</option>
        <option value="60">60 minutes</option>
        <option value="90">90 minutes</option>
        <option value="120">120 minutes</option>
      </select>

      <label>Message to the teacher</label>
      <textarea
        value={sessionNote}
        onChange={e => setSessionNote(e.target.value)}
        placeholder="Tell them what you'd like to learn..."
        rows={4}
        maxLength={1000}
      />

      <div className="form-footer">
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setSelectedSkill(null);
            navigate("Marketplace");
          }}
        >
          Cancel
        </button>

        <button
          className="primary-button"
          disabled={saving}
        >
          {saving ? "Sending..." : "Send request →"}
        </button>
      </div>
    </form>
  </section>
)}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
