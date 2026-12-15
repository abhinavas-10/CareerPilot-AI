import { describe, it, expect } from "vitest";
import { sample, detect, localReport } from "./demo";
import {
  average,
  upcoming,
  periods,
  sortJobs,
  offsetDate,
  localDate,
} from "./model";

describe("dashboard", () => {
  it("uses real records for counts and interview times", () => {
    const { jobs } = sample();
    expect(jobs.length).toBe(48);
    expect(upcoming(jobs)).toHaveLength(3);
    expect(average(jobs)).toBe(82);
    const edited = { ...jobs[0], status: "Offer" as const };
    expect(upcoming([edited, ...jobs.slice(1)])).toHaveLength(2);
  });
  it("includes zero scores and skips unscored roles", () => {
    const j = sample().jobs[0];
    expect(
      average([
        { ...j, score: 0 },
        { ...j, score: 100 },
        { ...j, score: null },
      ]),
    ).toBe(50);
    expect(average([])).toBeNull();
  });
  it("groups calendar days once across time zone boundaries", () => {
    const { jobs } = sample();
    const points = periods(jobs, 30, 10);
    expect(points.flatMap((p) => p.group)).toHaveLength(jobs.length);
    expect(points[0].start).toEqual(localDate(offsetDate(-29)));
    expect(points.at(-1)?.end).toEqual(localDate());
    expect(periods(jobs, 7, 7).flatMap((p) => p.group)).toHaveLength(16);
  });
  it("excludes past interviews and sorts recent jobs first", () => {
    const { jobs } = sample();
    expect(
      upcoming([{ ...jobs[0], interview: offsetDate(-1).toISOString() }]),
    ).toHaveLength(0);
    expect(sortJobs([...jobs].reverse())[0].applied).toBe(localDate());
  });
});
describe("demo analysis", () => {
  const input = {
    role: "Developer",
    company: "Example",
    description: "Use Python and Docker. Collaborate using Git and PostgreSQL.",
    use_ai: false,
  };
  it("does not award duplicate or substring matches", () => {
    expect(
      detect("cpp, C++, React.js, JavaScript and PostgreSQL").sort(),
    ).toEqual(["C++", "JavaScript", "PostgreSQL", "React"]);
  });
  it("builds a practice plan from gaps and handles no evidence", () => {
    const { resume } = sample();
    const described = {
      ...input,
      description: input.description + " Deploy with Kubernetes.",
    };
    const result = localReport(described, resume);
    expect(result.score).toBe(80);
    expect(result.roadmap[0].title).toContain("Kubernetes");
    expect(localReport(described, null).score).toBeNull();
    expect(
      localReport({ ...input, description: "No terms here" }, resume).score,
    ).toBeNull();
  });
});
