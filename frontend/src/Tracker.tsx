import { useState, type FormEvent } from "react";
import { Plus, Search, Ellipsis, Trash2 } from "lucide-react";
import {
  type Actions,
  type Edit,
  type Job,
  type Status,
  api,
  dateLabel,
  localDate,
  message,
  sortJobs,
  statuses,
} from "./model";
import { Company } from "./Art";
import { Modal, Select, Busy, Empty, ErrorBox } from "./Shared";

export function JobList({
  jobs,
  edit,
}: {
  jobs: Job[];
  edit: (j: Edit) => void;
}) {
  if (!jobs.length)
    return (
      <Empty title="No applications here">
        Add an application or change the filters.
      </Empty>
    );
  return (
    <div className="job-table">
      <div className="job-row headings">
        <span>Company</span>
        <span>Job title</span>
        <span>Date applied</span>
        <span>Status</span>
        <span>Match score</span>
        <span />
      </div>
      {jobs.map((job) => (
        <button
          className="job-row"
          key={job.id}
          onClick={() => edit(job)}
          aria-label={"Edit " + job.role + " at " + job.company}
        >
          <span className="flex items-center gap-3 min-w-0">
            <Company name={job.company} />
            <strong className="truncate">{job.company}</strong>
          </span>
          <span className="truncate">{job.role}</span>
          <span className="muted">{dateLabel(job.applied, true)}</span>
          <span className={"badge " + job.status}>{job.status}</span>
          <span
            className={
              "score " +
              (job.score == null
                ? ""
                : job.score < 65
                  ? "low"
                  : job.score < 80
                    ? "mid"
                    : "high")
            }
          >
            {job.score === null ? (
              "—"
            ) : (
              <>
                <i>
                  <i style={{ width: job.score + "%" }} />
                </i>
                {job.score}%
              </>
            )}
          </span>
          <Ellipsis size={19} />
        </button>
      ))}
    </div>
  );
}

export function Tracker({ data, edit }: Actions) {
  const [term, setTerm] = useState(""),
    [status, setStatus] = useState("All stages");
  const jobs = data.jobs.filter(
    (j) =>
      (status === "All stages" || j.status === status) &&
      (j.company + " " + j.role)
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <div className="section-head">
        <div>
          <h1>Applications</h1>
          <p>Open any role to update its status, interview time or notes.</p>
        </div>
        <button className="primary" onClick={() => edit({})}>
          <Plus size={18} />
          Add application
        </button>
      </div>
      <section className="card recent">
        <div className="panel-title filters">
          <label className="input-icon">
            <Search size={17} />
            <input
              aria-label="Search applications"
              placeholder="Search companies or roles"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <Select
            label="Filter by stage"
            value={status}
            set={setStatus}
            choices={["All stages", ...statuses]}
          />
        </div>
        <JobList jobs={jobs} edit={edit} />
      </section>
    </>
  );
}

export function JobEditor({
  initial,
  close,
  data,
  update,
  demo,
}: Actions & { initial: Edit; close: () => void }) {
  const [status, setStatus] = useState<Status>(initial.status || "Applied");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [remove, setRemove] = useState(false);
  const t = initial.interview ? new Date(initial.interview) : null;
  const time = t ? localDate(t) + "T" + t.toTimeString().slice(0, 5) : "";
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const read = (key: string) => String(form.get(key) || "").trim();
    const rest = data.jobs.filter((j) => j.id !== initial.id);
    setBusy(true);
    setError("");
    try {
      if (remove) {
        if (!demo) await api("/jobs/" + initial.id, "DELETE");
        update({ jobs: rest }, "Application deleted");
      } else {
        const interview = read("interview");
        if (!read("company") || !read("role"))
          throw new Error("Enter the company and job title.");
        if (interview && interview.slice(0, 10) < read("applied"))
          throw new Error("The interview cannot be before you applied.");
        const payload = {
          role: read("role"),
          company: read("company"),
          status,
          applied: read("applied"),
          interview: interview ? new Date(interview).toISOString() : null,
          notes: read("notes"),
          score: read("score") ? Number(read("score")) : null,
        };
        const saved = demo
          ? { ...payload, id: initial.id || crypto.randomUUID() }
          : await api<Job>(
              initial.id ? "/jobs/" + initial.id : "/jobs",
              initial.id ? "PUT" : "POST",
              payload,
            );
        update(
          { jobs: sortJobs([saved, ...rest]) },
          initial.id ? "Application updated" : "Application added",
        );
      }
      close();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={
        remove
          ? "Delete application?"
          : initial.id
            ? "Edit application"
            : "Add application"
      }
      close={close}
      busy={busy}
    >
      <form onSubmit={save} className="form">
        {remove ? (
          <p>
            Remove {initial.role} at {initial.company} from your tracker? This
            cannot be undone.
          </p>
        ) : (
          <>
            <label>
              Company
              <input
                name="company"
                placeholder="Company name"
                defaultValue={initial.company}
                required
                maxLength={100}
              />
            </label>
            <label>
              Job title
              <input
                name="role"
                placeholder="e.g. Junior Software Engineer"
                defaultValue={initial.role}
                required
                maxLength={120}
              />
            </label>
            <div className="pair">
              <label>
                Status
                <Select
                  label="Status"
                  choices={statuses}
                  value={status}
                  set={(s) => setStatus(s as Status)}
                />
              </label>
              <label>
                Date applied
                <input
                  name="applied"
                  type="date"
                  defaultValue={initial.applied || localDate()}
                  required
                  min="1970-01-01"
                  max={localDate()}
                />
              </label>
            </div>
            {status === "Interview" && (
              <label>
                Interview time (local, optional)
                <input
                  name="interview"
                  type="datetime-local"
                  defaultValue={time}
                />
              </label>
            )}
            <label>
              Match score (optional)
              <input
                name="score"
                type="number"
                min={0}
                max={100}
                placeholder="0 to 100"
                defaultValue={initial.score ?? ""}
              />
            </label>
            <label>
              Notes
              <textarea
                name="notes"
                maxLength={3000}
                rows={3}
                defaultValue={initial.notes}
                placeholder="Next steps, contact person or interview round"
              />
            </label>
          </>
        )}
        <ErrorBox error={error} />
        <div className="actions">
          {initial.id && !remove && (
            <button
              aria-label="Delete application"
              className="icon-btn danger mr-auto"
              disabled={busy}
              type="button"
              onClick={() => setRemove(true)}
            >
              <Trash2 size={18} />
            </button>
          )}
          <button
            type="button"
            className="secondary"
            onClick={() => (remove ? setRemove(false) : close())}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className={remove ? "destructive" : "primary"}
          >
            {busy ? (
              <Busy />
            ) : remove ? (
              "Delete"
            ) : initial.id ? (
              "Save changes"
            ) : (
              "Add application"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
