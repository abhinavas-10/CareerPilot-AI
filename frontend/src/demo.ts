import {
  localDate,
  offsetDate,
  type Analysis,
  type AnalysisInput,
  type Job,
  type Resume,
  type Workspace,
} from "./model";
import catalog from "../../backend/app/skills.json";

export function detect(text: string) {
  const clean = text.toLowerCase().replace(/\s+/g, " ");
  return Object.entries(catalog)
    .filter(([skill, aliases]) =>
      [skill, ...aliases].some((term) => {
        const token = term.toLowerCase();
        let index = clean.indexOf(token);
        while (index >= 0) {
          if (
            !/[\w#+]/.test(clean[index - 1] || "") &&
            !/[\w#+]/.test(clean[index + token.length] || "")
          )
            return true;
          index = clean.indexOf(token, index + 1);
        }
        return false;
      }),
    )
    .map(([name]) => name);
}

export function localReport(
  input: AnalysisInput,
  resume: Resume | null,
): Analysis {
  const { role, company, description } = input;
  const required = detect(description);
  const matched = required.filter((s) => resume?.skills.includes(s)),
    missing = required.filter((s) => !matched.includes(s));
  const focus = (
    missing.length ? missing : matched.length ? matched : [role]
  ).slice(0, 3);
  const strength = matched[0] || role;
  return {
    id: crypto.randomUUID(),
    role,
    company,
    description,
    matched,
    missing,
    completed: [],
    score:
      resume && required.length
        ? Math.round((matched.length / required.length) * 100)
        : null,
    source: "local",
    questions: [
      {
        question: "Which project best prepares you to work as a " + role + "?",
        hint: "Choose a relevant project and explain the problem, your specific contribution, and one measurable result.",
      },
      {
        question:
          "How would you use " + focus[0] + " to solve a problem in this role?",
        hint: "Name a responsibility in the posting. Describe a small example and a way to test it.",
      },
      {
        question:
          "What was the hardest issue you faced while working with " +
          strength +
          "?",
        hint: "Walk through the symptoms, your first theory and the evidence that changed your mind.",
      },
      {
        question: "When would you avoid using " + focus.at(-1) + "?",
        hint: "Discuss trade-offs with an alternative and explain how the project constraints affect your choice.",
      },
      {
        question: "How would you help a new teammate learn " + focus[0] + "?",
        hint: "Start with a small exercise, explain a common mistake and describe how you would check their understanding.",
      },
    ],
    roadmap: [
      ...focus.map((t) => ({
        title: "Practice " + t,
        task:
          "Choose a responsibility from the job description and build a small example using " +
          t +
          ". Write down your approach and test one edge case.",
      })),
      {
        title: "Build a portfolio project",
        task:
          "Combine " +
          focus.join(", ") +
          " in a project relevant to the " +
          role +
          " role. Show the outcome in a short case study.",
      },
      {
        title: "Rehearse your answers",
        task:
          "Record a two-minute walkthrough of your work with " +
          strength +
          ". Ask a friend to challenge a decision and refine your answer.",
      },
    ],
  };
}
const companies = [
  "Google",
  "Stripe",
  "Microsoft",
  "Figma",
  "Spotify",
  "Notion",
  "Adobe",
  "Amazon",
  "Atlassian",
  "Slack",
  "Razorpay",
  "Canva",
  "Flipkart",
  "Airbnb",
  "Dropbox",
  "HubSpot",
  "Netflix",
  "Uber",
  "LinkedIn",
  "Shopify",
  "GitHub",
  "Asana",
  "Salesforce",
  "Swiggy",
  "Cisco",
  "Oracle",
  "Datadog",
  "Wise",
  "Box",
  "Zoom",
  "Intuit",
  "CRED",
  "Twilio",
  "Pinterest",
  "Zomato",
  "IBM",
  "Grab",
  "PayPal",
  "Vercel",
  "Cloudflare",
  "Meesho",
  "Square",
  "PhonePe",
  "Zoho",
  "NVIDIA",
  "Walmart",
  "Tesla",
  "Accenture",
];
const roles = [
  "Software Engineer",
  "Frontend Developer",
  "Software Engineer Intern",
  "Product Engineer",
  "Backend Developer",
  "Full Stack Developer",
  "Associate Engineer",
  "Data Analyst",
  "Python Developer",
];
export function sample(): Workspace {
  const jobs: Job[] = [];
  // Daily offsets for 10 three-day intervals. The chart and metrics read these same records.
  const volumes = [8, 5, 7, 3, 6, 4, 5, 3, 5, 2];
  volumes.forEach((total, i) => {
    for (let j = 0; j < total; j++) {
      const k = jobs.length,
        days = i * 3 + Math.floor((j * 3) / total);
      const interview = [0, 2, 3, 10, 16, 24, 31, 44].indexOf(k);
      const scheduled = interview >= 0 && interview < 3;
      const status =
        interview >= 0
          ? "Interview"
          : [13, 25, 46].includes(k)
            ? "Offer"
            : k % 7 === 4
              ? "Screening"
              : k > 8 && k % 3 === 0
                ? "Rejected"
                : "Applied";
      jobs.push({
        id: "sample-" + k,
        company: companies[k],
        role: roles[k % roles.length],
        applied: localDate(offsetDate(-days)),
        status,
        interview: scheduled
          ? offsetDate(
              [1, 3, 5][interview],
              [10, 14, 11][interview],
              [30, 0, 0][interview],
            ).toISOString()
          : null,
        notes: scheduled
          ? ["Technical round", "Hiring manager round", "Portfolio discussion"][
              interview
            ]
          : "",
        score: [92, 88, 85, 78, 81, 93, 74, 84, 89, 80, 67, 76][k % 12],
      });
    }
  });
  const text =
    "Alex Morgan • Computer Science graduate\n\nSkills\nPython, JavaScript, HTML, CSS, TypeScript, React, Git, FastAPI, SQL, PostgreSQL, REST APIs, Testing, Figma, Docker.\n\nProjects\nCreated a responsive internship portal with React and FastAPI. Added validation, session management and a PostgreSQL dashboard. Worked with a team of four to test and deploy the application.";
  const resume = {
    text,
    filename: "Alex_Morgan_Resume.pdf",
    skills: detect(text),
  };
  return {
    user: { name: "Alex Morgan", email: "alex@example.com" },
    resume,
    jobs,
    ai_available: false,
    analysis: localReport(
      {
        role: "Frontend Developer",
        company: "Stripe",
        use_ai: false,
        description:
          "Build accessible web experiences using React, JavaScript, TypeScript, HTML and CSS. Work closely with design in Figma. Experience with Git, REST APIs, Jest and Next.js is preferred.",
      },
      resume,
    ),
  };
}
export async function readDemoPdf(file: File): Promise<Resume> {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    if (doc.numPages > 12) throw new Error();
    const lines = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const p = await doc.getPage(page);
      const { items } = await p.getTextContent();
      lines.push(items.map((it) => ("str" in it ? it.str : "")).join(" "));
    }
    const text = lines.join("\n").trim();
    if (text.length < 20 || text.length > 80000) throw new Error();
    return { filename: file.name, text, skills: detect(text) };
  } catch {
    throw new Error(
      "Choose an unlocked PDF with selectable text and up to 12 pages.",
    );
  } finally {
    await task.destroy();
  }
}
