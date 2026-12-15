import { useRef, useState, type FormEvent } from "react";
import {
  Plus,
  FileText,
  UploadCloud,
  Trash2,
  Sparkles,
  ChevronDown,
  MessagesSquare,
  Route,
  CheckCircle2,
  Check,
} from "lucide-react";
import {
  type Actions,
  api,
  type Analysis,
  type Resume,
  message,
} from "./model";
import { readDemoPdf, localReport } from "./demo";
import { Busy, Empty, ErrorBox, Modal } from "./Shared";

function Tags({ list, tone = "" }: { list: string[]; tone?: string }) {
  return list.length ? (
    <div className={"tags " + tone}>
      {list.map((s) => (
        <span key={s}>{s}</span>
      ))}
    </div>
  ) : (
    <p>No skills in this category.</p>
  );
}

export function ResumePage({
  data: { resume, analysis },
  demo,
  go,
  update,
}: Actions) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState(false);
  async function upload(file?: File) {
    if (!file || busy) return;
    setError("");
    setBusy(true);
    try {
      if (file.size > 5 * 1024 * 1024)
        throw new Error("Choose a PDF under 5 MB.");
      if (file.type !== "application/pdf")
        throw new Error("Choose a PDF document.");
      const form = new FormData();
      form.append("file", file);
      const result = demo
        ? await readDemoPdf(file)
        : await api<Resume>("/resume", "POST", form);
      update({ resume: result, analysis: null }, "Resume processed");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  async function remove() {
    setBusy(true);
    setConfirm(false);
    setError("");
    try {
      if (!demo) await api("/resume", "DELETE");
      update({ resume: null, analysis: null }, "Resume and report removed");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-head">
        <div>
          <h1>My resume</h1>
          <p>
            Review the extracted text before comparing your skills with a role.
          </p>
        </div>
        {resume && (
          <button className="primary" onClick={() => go("Job analyzer")}>
            <Sparkles size={17} />
            Analyze job
          </button>
        )}
      </div>
      <div className="columns">
        <section className="card padded stack">
          <h2>{resume ? "Current resume" : "Upload your resume"}</h2>
          {resume && (
            <div className="file-line">
              <FileText size={22} />
              <strong className="truncate">{resume.filename}</strong>
              <button
                className="icon-btn danger ml-auto"
                disabled={busy}
                aria-label="Delete resume"
                onClick={() => setConfirm(true)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          )}
          <input
            hidden
            ref={fileRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <button
            disabled={busy}
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files[0]);
            }}
            onClick={() => fileRef.current?.click()}
          >
            {busy ? (
              <Busy text="Processing PDF…" />
            ) : (
              <>
                <UploadCloud size={28} />
                <strong>
                  {resume ? "Replace PDF" : "Choose a PDF"} or drop it here
                </strong>
                <span>Up to 5 MB and 12 pages. Selectable text only.</span>
              </>
            )}
          </button>
          <ErrorBox error={error} />
          <p>
            {demo
              ? "Demo files are read in this browser and disappear on refresh."
              : "Only extracted text, detected skills and the file name are saved to your account."}{" "}
            {analysis &&
              "Uploading a new resume clears the current report and roadmap."}
          </p>
          {resume && (
            <>
              <h3>Detected skills ({resume.skills.length})</h3>
              <Tags list={resume.skills} />
            </>
          )}
        </section>
        <section className="card padded stack">
          <h2>Extracted text</h2>
          {resume ? (
            <pre className="resume-text">{resume.text}</pre>
          ) : (
            <Empty title="Your text will appear here">
              Try exporting your document as a PDF with selectable text.
            </Empty>
          )}
        </section>
      </div>
      {confirm && (
        <Modal title="Delete resume?" close={() => setConfirm(false)}>
          <p>
            Delete the extracted text, current analysis and roadmap? Scores on
            tracked applications will stay in place.
          </p>
          <div className="actions mt-5">
            <button className="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button className="destructive" onClick={remove}>
              Delete resume
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Source({ report }: { report: Analysis }) {
  return (
    <div className={"source " + report.source}>
      <Sparkles size={16} />
      {report.source === "groq"
        ? "Interview questions and roadmap generated by Groq"
        : report.source === "fallback"
          ? "Groq was unavailable. A local practice plan is shown."
          : "Local practice plan · No AI service used"}
    </div>
  );
}

export function Analyzer({
  data: { analysis: report, resume, ai_available },
  go,
  edit,
  update,
  demo,
}: Actions) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [clear, setClear] = useState(false);
  const [role, setRole] = useState(report?.role || ""),
    [company, setCompany] = useState(report?.company || ""),
    [description, setDescription] = useState(report?.description || "");
  const output = useRef<HTMLElement>(null);
  const changed =
    report &&
    (role !== report.role ||
      company !== report.company ||
      description !== report.description);
  async function analyze(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = {
      role: role.trim(),
      company: company.trim(),
      description: description.trim(),
      use_ai: new FormData(e.currentTarget).has("ai"),
    };
    if (!payload.role || payload.description.length < 30) {
      setError(
        "Enter a title and at least 30 characters of the job description.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const analysis = demo
        ? localReport(payload, resume)
        : await api<Analysis>("/analysis", "POST", payload);
      update({ analysis }, "Job analyzed");
      setRole(analysis.role);
      setCompany(analysis.company);
      setDescription(analysis.description);
      if (innerWidth < 930)
        setTimeout(
          () => output.current?.scrollIntoView({ behavior: "smooth" }),
          100,
        );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setError("");
    setBusy(true);
    setClear(false);
    try {
      if (!demo) await api("/analysis", "DELETE");
      update({ analysis: null }, "Report deleted");
      setRole("");
      setCompany("");
      setDescription("");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-head">
        <div>
          <h1>Job analyzer</h1>
          <p>
            Compare your resume with a job description and build a practice
            plan.
          </p>
        </div>
        <button className="secondary" onClick={() => go("My resume")}>
          <FileText size={17} />
          {resume ? "Review resume" : "Upload resume"}
        </button>
      </div>
      <div className="columns">
        <form className="card padded form" onSubmit={analyze}>
          <div className="panel-title">
            <h2>Job details</h2>
            <button
              type="button"
              className="link"
              onClick={() => {
                setCompany("");
                setRole("");
                setDescription("");
                setError("");
              }}
            >
              Clear fields
            </button>
          </div>
          <label>
            Job title
            <input
              required
              maxLength={120}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Frontend Developer"
            />
          </label>
          <label>
            Company (optional)
            <input
              maxLength={100}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company name"
            />
          </label>
          <label>
            Job description
            <textarea
              required
              rows={7}
              minLength={30}
              maxLength={12000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the role, responsibilities and required skills here."
            />
          </label>
          {ai_available ? (
            <label className="consent">
              <input type="checkbox" name="ai" />
              Use Groq for coaching. Share the job title, description and
              matched and missing skill names. Remove personal information
              first.
            </label>
          ) : (
            <p>
              Local mode uses skill matching and practice templates.{" "}
              {demo
                ? "This demo runs in your browser."
                : "Configure a Groq key on the server for AI coaching."}
            </p>
          )}
          {report && (
            <small>
              A new analysis replaces your latest report and roadmap progress.
            </small>
          )}
          <ErrorBox error={error} />
          <button className="primary" disabled={busy}>
            {busy ? (
              <Busy text="Analyzing…" />
            ) : (
              <>
                <Sparkles size={17} />
                Analyze job
              </>
            )}
          </button>
        </form>
        <section ref={output} className="card padded stack result">
          <div className="panel-title">
            <h2>{changed ? "Last saved analysis" : "Match report"}</h2>
            {report && (
              <button
                className="icon-btn danger"
                disabled={busy}
                aria-label="Delete report"
                onClick={() => setClear(true)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          {busy ? (
            <div className="skeleton" />
          ) : report ? (
            <>
              <h3>
                {report.role}
                {report.company && " · " + report.company}
              </h3>
              {report.score !== null ? (
                <div className="match">
                  <div
                    className="coverage-ring"
                    style={{
                      background:
                        "conic-gradient(var(--accent) " +
                        report.score +
                        "%, var(--border) 0)",
                    }}
                  >
                    <strong>{report.score}%</strong>
                  </div>
                  <div>
                    <strong>
                      {report.matched.length} of{" "}
                      {report.matched.length + report.missing.length} skills
                      found
                    </strong>
                    <p>
                      Every recognized skill in the description has equal
                      weight. This measures keyword coverage, not hiring odds.
                    </p>
                  </div>
                </div>
              ) : (
                <p>
                  {resume
                    ? "No skills from the catalog were detected in the job description. Add specific requirements to get a score."
                    : "Upload a resume for a match score. You can still use the practice plan."}
                </p>
              )}
              {resume && (
                <>
                  <h3>Matched skills</h3>
                  <Tags list={report.matched} tone="good" />
                </>
              )}
              <h3>{resume ? "Missing from resume" : "Skills in this job"}</h3>
              <Tags list={report.missing} tone="gap" />
              <Source report={report} />
              <div className="flex gap-2 flex-wrap">
                <button
                  className="secondary"
                  onClick={() => go("Interview prep")}
                >
                  <MessagesSquare size={17} />
                  Interview prep
                </button>
                <button
                  className="secondary"
                  onClick={() => go("Learning roadmap")}
                >
                  <Route size={17} />
                  Roadmap
                </button>
              </div>
              <button
                className="primary"
                onClick={() =>
                  edit({
                    role: report.role,
                    company: report.company,
                    score: report.score,
                  })
                }
              >
                <Plus size={16} />
                Add to applications
              </button>
            </>
          ) : (
            <Empty title="Ready to compare">
              {!resume && (
                <button className="link" onClick={() => go("My resume")}>
                  Upload a resume for a score
                </button>
              )}
              Enter job details to see skills, interview questions and a
              roadmap.
            </Empty>
          )}
        </section>
      </div>
      {clear && (
        <Modal title="Delete the current report?" close={() => setClear(false)}>
          <p>This also clears your saved practice plan and progress.</p>
          <div className="actions mt-5">
            <button className="secondary" onClick={() => setClear(false)}>
              Cancel
            </button>
            <button className="destructive" onClick={remove}>
              Delete report
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Practice({
  data: { analysis: r },
  go,
  update,
  demo,
  roadmap,
}: Actions & { roadmap: boolean }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function toggle(i: number) {
    if (!r || busy) return;
    setBusy(true);
    setError("");
    const completed = r.completed.includes(i)
      ? r.completed.filter((x) => x !== i)
      : [...r.completed, i];
    try {
      const analysis = demo
        ? { ...r, completed }
        : await api<Analysis>("/analysis/progress", "PUT", {
            completed,
            report_id: r.id,
          });
      update({ analysis });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-head">
        <div>
          <h1>{roadmap ? "Learning roadmap" : "Interview prep"}</h1>
          <p>
            {r
              ? [r.role, r.company].filter(Boolean).join(" · ")
              : "Start with a role you want to apply for."}
          </p>
        </div>
        <button className="primary" onClick={() => go("Job analyzer")}>
          <Sparkles size={17} />
          Analyze job
        </button>
      </div>
      {!r ? (
        <section className="card padded">
          <Empty title="Analyze a job to get started">
            Your personalized {roadmap ? "plan" : "questions"} will appear here.
          </Empty>
        </section>
      ) : (
        <>
          <section className="card padded stack">
            <div className="panel-title flex-wrap">
              <h2>
                {roadmap
                  ? r.completed.length +
                    " of " +
                    r.roadmap.length +
                    " weeks complete"
                  : r.questions.length + " practice questions"}
              </h2>
              <Source report={r} />
            </div>
            <ErrorBox error={error} />
            {roadmap ? (
              <>
                <progress value={r.completed.length} max={r.roadmap.length} />
                {r.roadmap.map(({ title, task }, i) => (
                  <button
                    className={
                      "task " + (r.completed.includes(i) ? "done" : "")
                    }
                    key={i}
                    disabled={busy}
                    onClick={() => toggle(i)}
                    aria-pressed={r.completed.includes(i)}
                  >
                    <span>
                      {r.completed.includes(i) ? (
                        <CheckCircle2 size={21} />
                      ) : (
                        i + 1
                      )}
                    </span>
                    <div>
                      <h3>
                        Week {i + 1} · {title}
                      </h3>
                      <p>{task}</p>
                    </div>
                    <span className="check">
                      {r.completed.includes(i) && <Check size={16} />}
                    </span>
                  </button>
                ))}
              </>
            ) : (
              <>
                <p>
                  Practice out loud, then open a question to see the answer
                  guide.
                </p>
                {r.questions.map(({ question, hint }, i) => (
                  <details key={i} className="question">
                    <summary>
                      <span>{i + 1}</span>
                      {question}
                      <ChevronDown size={18} />
                    </summary>
                    <p>{hint}</p>
                  </details>
                ))}
              </>
            )}
            <div className="flex justify-end">
              <button
                className="secondary"
                onClick={() =>
                  go(roadmap ? "Interview prep" : "Learning roadmap")
                }
              >
                {roadmap ? "Interview prep" : "Learning roadmap"}
              </button>
            </div>
          </section>
        </>
      )}
    </>
  );
}
