export const statuses = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
] as const;
export type Status = (typeof statuses)[number];
export type Job = {
  id: string;
  company: string;
  role: string;
  status: Status;
  applied: string;
  interview: string | null;
  notes: string;
  score: number | null;
};
export type JobData = Omit<Job, "id">;
export type Resume = { text: string; skills: string[]; filename: string };
export type AnalysisInput = {
  role: string;
  company: string;
  description: string;
  use_ai: boolean;
};
export type Analysis = Omit<AnalysisInput, "use_ai"> & {
  id: string;
  matched: string[];
  missing: string[];
  score: number | null;
  source: "local" | "groq" | "fallback";
  questions: { question: string; hint: string }[];
  roadmap: { title: string; task: string }[];
  completed: number[];
};
export type Workspace = {
  user: { name: string; email: string };
  jobs: Job[];
  resume: Resume | null;
  analysis: Analysis | null;
  ai_available: boolean;
};
export type Page =
  | "Dashboard"
  | "Applications"
  | "My resume"
  | "Job analyzer"
  | "Interview prep"
  | "Learning roadmap"
  | "Settings"
  | "Help center";
export type Edit = Partial<Job>;
export type Actions = {
  data: Workspace;
  demo: boolean;
  go: (p: Page) => void;
  edit: (job: Edit) => void;
  update: (change: Partial<Workspace>, message?: string) => void;
};
export const hosted = import.meta.env.MODE === "demo";
export function localDate(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function offsetDate(offset: number, hour = 12, minutes = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, minutes, 0, 0);
  return date;
}
export const dateLabel = (iso: string, year = false) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
  });
export const sortJobs = (jobs: Job[]) =>
  [...jobs].sort((a, b) => b.applied.localeCompare(a.applied));
export const upcoming = (jobs: Job[]) =>
  jobs
    .filter(
      (j) =>
        j.status === "Interview" &&
        j.interview &&
        Date.parse(j.interview) >= Date.now(),
    )
    .sort((a, b) => Date.parse(a.interview!) - Date.parse(b.interview!));
export const timeLabel = (j: Job) =>
  new Date(j.interview!).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export function average(jobs: Job[]) {
  const scores = jobs.flatMap((j) => (j.score == null ? [] : [j.score]));
  return scores.length
    ? Math.round(scores.reduce((n, s) => n + s, 0) / scores.length)
    : null;
}
export function periods(jobs: Job[], days: number, parts: number) {
  const step = days / parts;
  return Array.from({ length: parts }, (_, i) => {
    const start = localDate(offsetDate(1 - days + step * i)),
      end = localDate(offsetDate(step * (i + 1) - days));
    const group = jobs.filter((j) => j.applied >= start && j.applied <= end);
    return { start, end, group };
  });
}
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      headers: {
        "X-CareerPilot": "1",
        ...(body && !form ? { "Content-Type": "application/json" } : {}),
      },
      body: form ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(35000),
    });
  } catch {
    throw new Error(
      "Unable to reach the server. Check your connection and try again.",
    );
  }
  if (res.status === 204) return undefined as T;
  const result = await res.json().catch(() => null);
  if (!res.ok || !result) {
    if (
      res.status === 401 &&
      path !== "/workspace" &&
      path !== "/auth/login" &&
      path !== "/auth/register"
    )
      window.dispatchEvent(new Event("signed-out"));
    throw new ApiError(
      res.status,
      result?.detail ||
        "The server could not complete the request. Please try again.",
    );
  }
  return result;
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
