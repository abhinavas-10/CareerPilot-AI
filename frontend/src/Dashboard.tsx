import { useId, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Gift,
  Target,
  Plus,
  Sparkles,
  TrendingUp,
  ChevronRight,
  Clock3,
} from "lucide-react";
import {
  average,
  dateLabel,
  localDate,
  offsetDate,
  periods,
  timeLabel,
  upcoming,
  type Actions,
  type Job,
} from "./model";
import { Company, Flight } from "./Art";
import { Empty, Select } from "./Shared";
import { JobList } from "./Tracker";

function curve(points: number[][]) {
  // A horizontal tangent on either side of each point keeps the curve between observations.
  return points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [px, py] = points[i - 1],
        d = (x - px) * 0.42;
      return (
        "C" + (px + d) + " " + py + " " + (x - d) + " " + y + " " + x + " " + y
      );
    })
    .join(" ");
}

function Sparkline({ values }: { values: number[] }) {
  const id = useId();
  const low = Math.min(...values),
    span = Math.max(...values) - low;
  const path = curve(
    values.map((n, i) => [
      (i * 100) / (values.length - 1),
      span ? 32 - ((n - low) / span) * 25 : 24,
    ]),
  );
  return (
    <svg
      viewBox="0 0 100 43"
      preserveAspectRatio="none"
      className="spark"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".26" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " L100 43H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
function Stats({ jobs }: { jobs: Job[] }) {
  const since = localDate(offsetDate(-6));
  const week = jobs.filter((j) => j.applied >= since);
  const interview = (j: Job) => j.status === "Interview",
    offer = (j: Job) => j.status === "Offer";
  const counts = [
    (a: Job[]) => a.length,
    (a: Job[]) => a.filter(interview).length,
    (a: Job[]) => a.filter(offer).length,
    (a: Job[]) => average(a) ?? 0,
  ];
  const bins = periods(jobs, 30, 10);
  return (
    <div className="metrics grid grid-cols-2 xl:grid-cols-4">
      {["Total applications", "Interviews", "Offers", "Avg. match score"].map(
        (name, i) => {
          const Icon = [BriefcaseBusiness, CalendarDays, Gift, Target][i];
          const amount = counts[i](jobs),
            recent = counts[i](week);
          const trend = bins.map(({ group }) => counts[i](group));
          return (
            <div key={name} className={"card metric color" + i}>
              <div className="metric-name">
                <span>
                  <Icon size={18} strokeWidth={2} />
                </span>
                {name}
              </div>
              <div className="metric-details">
                <div>
                  <strong>
                    {i === 3
                      ? average(jobs) == null
                        ? "—"
                        : amount + "%"
                      : amount}
                  </strong>
                  <p>
                    {i === 3 ? (
                      <>
                        {jobs.filter((j) => j.score !== null).length} scored
                        roles
                      </>
                    ) : (
                      <>
                        <span className={recent ? "gain" : ""}>
                          {recent > 0 && <TrendingUp size={14} />}{" "}
                          {recent ? "+" + recent : 0}
                        </span>{" "}
                        this week
                      </>
                    )}
                  </p>
                </div>
                <Sparkline values={trend} />
              </div>
            </div>
          );
        },
      )}
    </div>
  );
}

function Chart({ jobs }: { jobs: Job[] }) {
  const [range, setRange] = useState("Last 30 days");
  const [hover, setHover] = useState<number | null>(null);
  const days = Number(range.split(" ")[1]);
  const data = periods(jobs, days, days === 7 ? 7 : 10).map(
    ({ start, end, group }) => ({
      start,
      end,
      apps: group.length,
      calls: group.filter((j) => j.status === "Interview").length,
    }),
  );
  const max = Math.max(
    4,
    Math.ceil(Math.max(...data.map((d) => d.apps)) / 4) * 4,
  );
  const x = (i: number) => (i * 600) / (data.length - 1);
  const line = (k: "apps" | "calls") =>
    curve(data.map((d, i) => [x(i), 150 - (145 * d[k]) / max]));
  const point = hover !== null ? data[hover] : null;
  return (
    <section className="card activity">
      <div className="panel-title">
        <h2>Application activity</h2>
        <Select
          label="Activity period"
          value={range}
          set={(v) => {
            setHover(null);
            setRange(v);
          }}
          choices={["Last 7 days", "Last 30 days", "Last 90 days"]}
        />
      </div>
      <div className="legend">
        <span>Applications</span>
        <span>Interviews</span>
      </div>
      {data.some((d) => d.apps) ? (
        <div
          className="plot"
          role="group"
          aria-label="Applications by application date and how many are at interview stage"
        >
          {[0, 1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="gridline"
              style={{ top: ((5 + (n * 145) / 4) / 150) * 100 + "%" }}
            >
              <span>{(max * (4 - n)) / 4}</span>
            </div>
          ))}
          <svg
            viewBox="0 0 600 150"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              {["#7357f6", "#26b8aa"].map((c, i) => (
                <linearGradient key={i} id={"fill" + i} x2="0" y2="1">
                  <stop stopColor={c} stopOpacity={i ? 0.15 : 0.23} />
                  <stop offset="1" stopColor={c} stopOpacity=".01" />
                </linearGradient>
              ))}
            </defs>
            {(["apps", "calls"] as const).map((k, i) => (
              <g key={k}>
                <path
                  d={line(k) + "L600 150H0Z"}
                  fill={"url(#fill" + i + ")"}
                />
                <path
                  d={line(k)}
                  stroke={i ? "#21b8a6" : "#7356f5"}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={i ? 2.35 : 2.8}
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </svg>
          {data.map((d, i) => {
            const left = x(i) / 6 + "%";
            const caption =
              (d.start === d.end ? "" : dateLabel(d.start) + " – ") +
              dateLabel(d.end);
            return (
              <div key={d.end}>
                <button
                  className="chart-target"
                  aria-label={
                    caption +
                    ", " +
                    d.apps +
                    " applications, " +
                    d.calls +
                    " at interview"
                  }
                  style={{ left, width: 100 / (data.length - 1) + "%" }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => setHover(i)}
                />
                {(data.length === 7 ||
                  i % 2 === 0 ||
                  i === data.length - 1) && (
                  <span
                    className={
                      "x-label " +
                      ((i % 2 === 1 && i !== data.length - 1) || i === 8
                        ? "optional"
                        : "")
                    }
                    style={{ left }}
                  >
                    {dateLabel(d.end)}
                  </span>
                )}
                {hover === i && point && (
                  <div
                    className="chart-tip"
                    style={{
                      left,
                      transform:
                        i < 3
                          ? "translateX(0)"
                          : i >= data.length - 3
                            ? "translateX(-100%)"
                            : "translateX(-50%)",
                    }}
                  >
                    <b>{caption}</b>
                    <span>{point.apps} applications</span>
                    <span>{point.calls} at interview</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Empty title="No applications in this period">
          Choose a longer date range or add an application.
        </Empty>
      )}
    </section>
  );
}
export function Upcoming({
  jobs,
  edit,
}: {
  jobs: Job[];
  edit: (j: Job) => void;
}) {
  return jobs.length ? (
    <div className="meetings">
      {jobs.map((j) => {
        const date = localDate(new Date(j.interview!));
        const when =
          date === localDate()
            ? "Today"
            : date === localDate(offsetDate(1))
              ? "Tomorrow"
              : dateLabel(date);
        return (
          <button className="meeting" key={j.id} onClick={() => edit(j)}>
            <Company name={j.company} />
            <div className="min-w-0">
              <strong className="block truncate">{j.company}</strong>
              <span className="block truncate">{j.role}</span>
            </div>
            <div className="shrink-0 text-right ml-auto">
              <strong>{when}</strong>
              <span className="flex items-center justify-end gap-1">
                <Clock3 size={12} />
                {timeLabel(j)}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  ) : (
    <Empty title="No interviews scheduled">
      Add an interview time to a tracked role.
    </Empty>
  );
}
export function Dashboard(props: Actions & { openSchedule: () => void }) {
  const { data, edit, go, openSchedule } = props;
  const meetings = upcoming(data.jobs);
  const total = meetings.filter(
    (j) => localDate(new Date(j.interview!)) <= localDate(offsetDate(6)),
  ).length;
  return (
    <>
      <section className="hero">
        <Flight />
        <div className="hero-copy">
          <h1>
            {"Welcome" + (data.jobs.length ? " back, " : ", ")}
            {data.user.name.split(" ")[0]}!
          </h1>
          <p>
            {total ? (
              <>
                You have{" "}
                <b>
                  {total} interview{total !== 1 ? "s" : ""}
                </b>{" "}
                coming up this week.
              </>
            ) : (
              "Track your applications and get ready for your next interview."
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <button className="primary" onClick={() => edit({})}>
              <Plus size={18} />
              Add application
            </button>
            <button className="secondary" onClick={() => go("Job analyzer")}>
              <Sparkles size={17} />
              Analyze job
            </button>
          </div>
        </div>
      </section>
      <Stats jobs={data.jobs} />
      <div className="summary-grid">
        <Chart jobs={data.jobs} />
        <section className="card schedule">
          <div className="panel-title">
            <h2>Upcoming interviews</h2>
            <button className="link" onClick={openSchedule}>
              View all
              <ChevronRight size={15} />
            </button>
          </div>
          <Upcoming jobs={meetings.slice(0, 3)} edit={edit} />
        </section>
      </div>
      <section className="card recent">
        <div className="panel-title">
          <h2>Recent applications</h2>
          <button className="link" onClick={() => go("Applications")}>
            View all
            <ChevronRight size={15} />
          </button>
        </div>
        <JobList jobs={data.jobs.slice(0, 5)} edit={edit} />
      </section>
    </>
  );
}
