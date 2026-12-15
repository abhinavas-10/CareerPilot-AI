import {
  Component,
  useEffect,
  useState,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  ScanText,
  MessagesSquare,
  Route,
  Settings,
  CircleHelp,
  Moon,
  Sun,
  Bell,
  Menu,
  X,
  Search,
  ChevronsUpDown,
  FlaskConical,
  LogOut,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  PanelLeft,
  LockKeyhole,
  RotateCcw,
  Eye,
  EyeOff,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./styles.css";
import { Dashboard, Upcoming } from "./Dashboard";
import { Tracker, JobEditor } from "./Tracker";
import { Analyzer, Practice, ResumePage } from "./Coach";
import {
  api,
  ApiError,
  hosted,
  message,
  upcoming,
  type Edit,
  type Page,
  type Workspace,
  type Actions,
} from "./model";
import { sample } from "./demo";
import { Brand, Modal, Busy, Empty, ErrorBox } from "./Shared";
import { Company, Flight } from "./Art";

const icons = {
  Dashboard: LayoutDashboard,
  Applications: BriefcaseBusiness,
  "My resume": FileText,
  "Job analyzer": ScanText,
  "Interview prep": MessagesSquare,
  "Learning roadmap": Route,
  Settings,
  "Help center": CircleHelp,
};
const pages = Object.keys(icons) as Page[];
type Popup =
  "search" | "interviews" | "demo" | "logout" | "delete" | "reset" | null;

class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="center">
        <h2>Could not display the workspace</h2>
        <button className="primary" onClick={() => location.reload()}>
          Reload
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

function Auth({
  load,
  explore,
  expired,
}: {
  load: () => Promise<void>;
  explore: () => void;
  expired: boolean;
}) {
  const [signup, setSignup] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(
        signup ? "/auth/register" : "/auth/login",
        "POST",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      await load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <div className="auth-brand">
        <Brand />
        <div>
          <h1>Make your next move.</h1>
          <p>
            Track applications, find skill gaps and practice for your interviews
            in one workspace.
          </p>
        </div>
        <Flight />
      </div>
      <div className="center">
        <form className="form" onSubmit={submit}>
          <div className="mobile-brand">
            <Brand />
          </div>
          <div>
            <h1>{signup ? "Create your account" : "Welcome back"}</h1>
            <p>
              {expired
                ? "Your session ended. Sign in again."
                : signup
                  ? "Start your personal job search workspace."
                  : "Sign in to CareerPilot AI."}
            </p>
          </div>
          {signup && (
            <label>
              Full name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={60}
                pattern=".*\S.*"
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              maxLength={254}
            />
          </label>
          <label>
            Password
            <div className="password">
              <input
                name="password"
                type={visible ? "text" : "password"}
                required
                minLength={10}
                maxLength={128}
                autoComplete={signup ? "new-password" : "current-password"}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {signup && <small>Use 10 to 128 characters.</small>}
          </label>
          <ErrorBox error={error} />
          <button className="primary" disabled={busy}>
            {busy ? (
              <Busy text="Please wait…" />
            ) : signup ? (
              "Create account"
            ) : (
              "Sign in"
            )}
          </button>
          <button
            type="button"
            className="link justify-center"
            disabled={busy}
            onClick={() => {
              setSignup(!signup);
              setError("");
            }}
          >
            {signup
              ? "Already registered? Sign in"
              : "New to CareerPilot? Create account"}
          </button>
          <hr />
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={explore}
          >
            <FlaskConical size={17} />
            Explore demo workspace
          </button>
        </form>
      </div>
    </main>
  );
}

function App() {
  const [data, setData] = useState<Workspace | null>(() =>
    hosted ? sample() : null,
  );
  const [demo, setDemo] = useState(hosted),
    [pending, setPending] = useState(!hosted),
    [failed, setFailed] = useState(""),
    [expired, setExpired] = useState(false);
  const [page, setPage] = useState<Page>("Dashboard"),
    [popup, setPopup] = useState<Popup>(null),
    [editor, setEditor] = useState<Edit | null>(null);
  const [drawer, setDrawer] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [query, setQuery] = useState(""),
    [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [dark, setDark] = useState(
    () => localStorage.getItem("pilot-theme") === "dark",
  );
  const [seen, setSeen] = useState("");
  const timer = useRef<number>(0);
  function clear(expired = false) {
    setExpired(expired);
    setData(null);
    setDemo(false);
    setPage("Dashboard");
    setPopup(null);
    setEditor(null);
    setDrawer(false);
    setQuery("");
    setToast("");
    setError("");
    setSeen("");
  }
  async function load() {
    try {
      const result = await api<Workspace>("/workspace");
      setData(result);
      setDemo(false);
      setExpired(false);
      setFailed("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setData(null);
        setFailed("");
      } else setFailed(message(e));
    } finally {
      setPending(false);
    }
  }
  useEffect(() => {
    if (!hosted) void load();
    const out = () => clear(true);
    window.addEventListener("signed-out", out);
    return () => window.removeEventListener("signed-out", out);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("pilot-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    document.title = (data ? page : "Sign in") + " · CareerPilot AI";
  }, [data, page]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
      if (data && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!editor && !popup) {
          setQuery("");
          setPopup("search");
          setDrawer(false);
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [data, editor, popup]);
  function explore() {
    setData(sample());
    setDemo(true);
    setFailed("");
    setPage("Dashboard");
    setPopup(null);
    setDrawer(false);
    setSeen("");
  }
  function go(p: Page) {
    setPage(p);
    setDrawer(false);
    setPopup(null);
    setQuery("");
    window.scrollTo({ top: 0 });
  }
  function edit(j: Edit) {
    setPopup(null);
    setEditor(j);
  }
  function update(change: Partial<Workspace>, msg?: string) {
    setData((current) => (current ? { ...current, ...change } : current));
    if (msg) {
      setToast(msg);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setToast(""), 2600);
    }
  }
  async function end() {
    setBusy(true);
    setError("");
    try {
      if (!demo)
        await api(
          popup === "delete" ? "/auth/account" : "/auth/logout",
          popup === "delete" ? "DELETE" : "POST",
        );
      clear();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const theme = (
    <button
      className="icon-btn"
      title={dark ? "Use light theme" : "Use dark theme"}
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      onClick={() => setDark(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  if (pending)
    return (
      <div className="center min-h-screen">
        <Brand />
        <div className="skeleton w-72" />
      </div>
    );
  if (failed)
    return (
      <div className="center min-h-screen">
        <Brand />
        <ErrorBox error={failed} />
        <button
          className="primary"
          onClick={() => {
            setPending(true);
            void load();
          }}
        >
          Retry
        </button>
        <button className="secondary" onClick={explore}>
          Explore demo workspace
        </button>
      </div>
    );
  if (!data)
    return (
      <>
        <div className="fixed right-5 top-5">{theme}</div>
        <Auth explore={explore} load={load} expired={expired} />
      </>
    );
  const props: Actions = { data, go, edit, update, demo };
  const initials = data.user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const meetings = upcoming(data.jobs);
  const scheduleKey = meetings.map((j) => j.id + j.interview).join("|");
  function schedule() {
    setSeen(scheduleKey);
    setPopup("interviews");
  }
  const nav = (p: Page) => {
    const Icon = icons[p];
    return (
      <button
        key={p}
        title={p}
        className={"nav-item " + (page === p ? "active" : "")}
        aria-current={page === p ? "page" : undefined}
        onClick={() => go(p)}
      >
        <Icon size={19} />
        <span>{p}</span>
        {p === "Applications" && <small>{data.jobs.length}</small>}
      </button>
    );
  };
  const term = query.trim().toLowerCase();
  const results = data.jobs
    .filter((j) => (j.company + " " + j.role).toLowerCase().includes(term))
    .slice(0, 6);
  const matches = pages.filter((p) => p.toLowerCase().includes(term));
  const dialogClose = () => {
    setPopup(null);
    setError("");
  };
  return (
    <div
      className={
        "shell " + (collapsed ? "compact " : "") + (drawer ? "drawer" : "")
      }
    >
      {drawer && (
        <button
          aria-label="Close sidebar"
          onClick={() => setDrawer(false)}
          className="scrim"
        />
      )}
      <aside>
        <div className="side-top">
          <button aria-label="CareerPilot home" onClick={() => go("Dashboard")}>
            <Brand />
          </button>
          <button
            className="icon-btn mobile ml-auto"
            aria-label="Close"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          <div className="nav-label">Workspace</div>
          {pages.slice(0, 3).map(nav)}
          <div className="nav-label tools">
            AI tools
            <Sparkles size={13} />
          </div>
          {pages.slice(3, 6).map(nav)}
        </nav>
        <div className="side-end">
          {pages.slice(6).map(nav)}
          <button
            className="profile"
            onClick={() => go("Settings")}
            title="Account settings"
          >
            <span className="avatar">{initials}</span>
            <div className="min-w-0">
              <b className="truncate block">{data.user.name}</b>
              <small className="truncate block">
                {demo ? "Demo workspace" : data.user.email}
              </small>
            </div>
            <ChevronsUpDown className="ml-auto shrink-0" size={16} />
          </button>
        </div>
      </aside>
      <div className="workspace" inert={drawer || undefined}>
        <header>
          <div className="bar">
            <button
              aria-label="Open navigation"
              className="icon-btn mobile"
              onClick={() => setDrawer(true)}
            >
              <Menu />
            </button>
            <button
              aria-label="Toggle sidebar"
              className="icon-btn desktop"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={19} />
            </button>
            <div className="separator desktop" />
            <strong className="truncate">{page}</strong>
            {demo && (
              <button className="demo" onClick={() => setPopup("demo")}>
                <FlaskConical size={13} />
                Demo<span> mode</span>
              </button>
            )}
            <button
              className="search-btn ml-auto"
              aria-label="Search workspace"
              onClick={() => {
                setQuery("");
                setPopup("search");
              }}
            >
              <Search size={17} />
              <span>Search...</span>
              <kbd>Ctrl K</kbd>
            </button>
            {theme}
            <button
              className="icon-btn bell"
              aria-label="Interview reminders"
              onClick={schedule}
            >
              <Bell />
              {seen !== scheduleKey && meetings.length > 0 && <i />}
            </button>
          </div>
        </header>
        <main className="content" key={page}>
          {page === "Dashboard" && (
            <Dashboard {...props} openSchedule={schedule} />
          )}
          {page === "Applications" && <Tracker {...props} />}
          {page === "My resume" && <ResumePage {...props} />}
          {page === "Job analyzer" && <Analyzer {...props} />}
          {(page === "Interview prep" || page === "Learning roadmap") && (
            <Practice {...props} roadmap={page === "Learning roadmap"} />
          )}
          {page === "Settings" && (
            <>
              <h1>Settings</h1>
              <section className="card padded stack">
                <h2>Account</h2>
                <div className="file-line">
                  <span className="avatar">{initials}</span>
                  <div className="min-w-0">
                    <h3>{data.user.name}</h3>
                    <p>{data.user.email}</p>
                  </div>
                </div>
                {demo ? (
                  <p>
                    This demo starts with sample records. Changes last until you
                    reload or reset this page.{" "}
                    {hosted
                      ? "Use the full application to register and save your own data."
                      : ""}
                  </p>
                ) : (
                  <p>Signing out ends all active sessions for this account.</p>
                )}
                <div className="flex gap-3 flex-wrap">
                  {!hosted && (
                    <button
                      className="secondary"
                      onClick={() => setPopup("logout")}
                    >
                      <LogOut size={16} />
                      {demo ? "Exit demo" : "Sign out"}
                    </button>
                  )}
                  {demo ? (
                    <button
                      className="secondary"
                      onClick={() => setPopup("reset")}
                    >
                      <RotateCcw size={16} />
                      Reset demo
                    </button>
                  ) : (
                    <button
                      className="link danger"
                      onClick={() => setPopup("delete")}
                    >
                      Delete account
                    </button>
                  )}
                </div>
              </section>
              <section className="card padded stack">
                <h2>Appearance</h2>
                <div className="flex items-center gap-3">
                  {theme}Switch to {dark ? "light" : "dark"} theme
                </div>
              </section>
              <section className="card padded stack">
                <h2>AI &amp; privacy</h2>
                <p>
                  {data.ai_available
                    ? "Groq is connected. Enable it for an individual analysis to send the role, job description and skill names."
                    : "Local coaching is active. No job content is sent to an AI service."}{" "}
                  The match score uses the same rules in both modes.
                </p>
                <button className="link" onClick={() => go("My resume")}>
                  <LockKeyhole size={16} />
                  Manage resume data
                </button>
              </section>
            </>
          )}
          {page === "Help center" && (
            <>
              <h1>Help center</h1>
              <section className="card padded stack">
                {[
                  [
                    "How do I get a match score?",
                    "Upload a selectable-text PDF in My resume. In Job analyzer, paste a description and run an analysis. A score of 75% means your resume mentions three of every four recognized skills. Review the matches because the catalog cannot understand every context or synonym.",
                  ],
                  [
                    "How do I track an interview?",
                    "Open an application, choose Interview and enter a local date and time. Future appointments appear under the bell. These reminders are shown in the app only.",
                  ],
                  [
                    "What do my statistics mean?",
                    "Totals count the current stage of each role. This week covers today and the prior six days by date applied. The chart groups applications by date, with a second line for those currently at Interview. Mini charts cover the last 30 days in three-day groups. The average uses only scored roles, including manually entered scores.",
                  ],
                  [
                    "Where is my roadmap saved?",
                    "Your latest report includes interview questions and checked weeks. Analyzing another role or changing your resume replaces this plan. Saved application scores remain independent.",
                  ],
                  [
                    "How does demo mode work?",
                    "The demo works in memory with a sample resume and applications. It uses local templates and a browser PDF reader. Refreshing discards your changes. The complete server app supports private accounts and optional Groq generation.",
                  ],
                ].map(([q, a]) => (
                  <details className="question" key={q}>
                    <summary>
                      {q}
                      <ChevronRight size={17} />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </section>
            </>
          )}
        </main>
      </div>
      {editor && (
        <JobEditor {...props} initial={editor} close={() => setEditor(null)} />
      )}
      {popup === "search" && (
        <Modal title="Search workspace" close={dialogClose}>
          <label className="input-icon">
            <Search size={17} />
            <input
              autoFocus
              aria-label="Search"
              placeholder="Search pages, companies or roles"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="search-list">
            {matches.map((p) => {
              const Icon = icons[p];
              return (
                <button key={p} onClick={() => go(p)}>
                  <Icon size={18} />
                  {p}
                </button>
              );
            })}
            {results.map((j) => (
              <button key={j.id} onClick={() => edit(j)}>
                <Company name={j.company} />
                <span className="truncate">
                  {j.company} · {j.role}
                </span>
              </button>
            ))}
            {!matches.length && !results.length && (
              <Empty title="No matching results" />
            )}
          </div>
        </Modal>
      )}
      {popup === "interviews" && (
        <Modal title="Upcoming interviews" close={dialogClose}>
          <p>All times are in your local time zone.</p>
          <Upcoming jobs={meetings} edit={edit} />
          <button
            className="secondary mt-4"
            onClick={() => edit({ status: "Interview" })}
          >
            Schedule an interview
          </button>
        </Modal>
      )}
      {popup === "demo" && (
        <Modal title="Demo workspace" close={dialogClose}>
          <div className="stack">
            <p>
              Explore sample job applications and a fictional resume. You can
              add roles, try a PDF and build a practice plan. Everything stays
              in this tab and resets on refresh.
            </p>
            <p>
              {hosted
                ? "The full project includes account registration, PostgreSQL storage and optional Groq coaching."
                : "Exit the demo to register or sign in to a private workspace."}
            </p>
            <div className="actions">
              {!hosted && (
                <button className="secondary" onClick={() => clear()}>
                  Exit demo
                </button>
              )}
              <button className="primary" onClick={dialogClose}>
                Continue exploring
              </button>
            </div>
          </div>
        </Modal>
      )}
      {(popup === "delete" || popup === "logout" || popup === "reset") && (
        <Modal
          title={
            popup === "delete"
              ? "Delete your account?"
              : popup === "reset"
                ? "Reset demo?"
                : demo
                  ? "Exit demo?"
                  : "Sign out?"
          }
          close={dialogClose}
          busy={busy}
        >
          <p>
            {popup === "delete"
              ? "Your profile, applications, resume text and analysis will be permanently removed."
              : demo
                ? "Your changes to the demo will be lost."
                : "All active sessions for this account will end."}
          </p>
          <ErrorBox error={error} />
          <div className="actions mt-6">
            <button className="secondary" onClick={dialogClose} disabled={busy}>
              Cancel
            </button>
            <button
              disabled={busy}
              className={popup === "delete" ? "destructive" : "primary"}
              onClick={popup === "reset" ? explore : end}
            >
              {busy ? (
                <Busy />
              ) : popup === "reset" ? (
                "Reset demo"
              ) : popup === "delete" ? (
                "Delete account"
              ) : demo ? (
                "Exit demo"
              ) : (
                "Sign out"
              )}
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
