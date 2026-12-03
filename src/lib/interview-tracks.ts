/**
 * Browser-safe, dependency-free interview config + prompt builders.
 * No server imports here: the UI and the tests both read this module.
 */

import { studyGuidance, type Study } from "./study";

export const DEFAULT_ROLE = "SDE";
export const DEFAULT_LEVEL = "Junior";
export const DEFAULT_TRACK: TrackId = "mixed";

export const ROLE_PRESETS = ["SDE", "Frontend Developer", "Backend Developer", "Data Analyst", "Product Manager", "UX Designer", "Marketing Manager"];

export const LEVELS = ["Intern", "Junior", "Mid-level", "Senior"];

export type TrackId =
  | "mixed"
  | "dsa"
  | "system-design"
  | "core-cs"
  | "technical"
  | "domain"
  | "coding"
  | "whiteboard"
  | "behavioral";

export type Track = {
  id: TrackId;
  label: string;
  hint: string;
  engineeringOnly?: boolean;
  generalOnly?: boolean;
  analystOnly?: boolean;
};

export const TRACKS: Track[] = [
  { id: "mixed", label: "Mixed", hint: "A realistic round: a bit of everything this role faces." },
  { id: "dsa", label: "DSA", hint: "Data structures and algorithms, with complexity analysis.", engineeringOnly: true },
  {
    id: "system-design",
    label: "System design",
    hint: "Scaling, trade-offs and architecture.",
    engineeringOnly: true,
  },
  { id: "core-cs", label: "Core CS", hint: "OS, DBMS, networks and OOP.", engineeringOnly: true },
  {
    id: "technical",
    label: "Technical",
    hint: "The tools and fundamentals this role uses every day.",
    generalOnly: true,
  },
  { id: "domain", label: "Domain", hint: "A realistic scenario from this role's day-to-day work.", generalOnly: true },
  { id: "coding", label: "Coding", hint: "SQL queries and Python/pandas data analysis, with sample data and expected results.", analystOnly: true },
  { id: "whiteboard", label: "Whiteboard", hint: "Metrics, experiments and business cases: reason through the analysis and trade-offs.", analystOnly: true },
  { id: "behavioral", label: "Behavioral", hint: "Ownership, conflict and past projects." },
];

export const QUESTION_COUNT = 5;

const ENGINEERING_KEYWORDS = [
  "sde",
  "swe",
  "software",
  "engineer",
  "developer",
  "dev",
  "programmer",
  "architect",
];

export function isEngineeringRole(role: string): boolean {
  const r = role.toLowerCase();
  return ENGINEERING_KEYWORDS.some((k) => r.includes(k));
}

export function isDataAnalystRole(role: string): boolean {
  return /\bdata[\s-]+analyst\b/i.test(role.trim());
}

/** Each supported role family has its own interview rounds. */
export function tracksForRole(role: string): Track[] {
  if (isDataAnalystRole(role)) {
    return TRACKS.filter((t) => t.id === "mixed" || t.analystOnly || t.id === "behavioral");
  }
  const engineering = isEngineeringRole(role);
  return TRACKS.filter((t) => !t.analystOnly && (engineering ? !t.generalOnly : !t.engineeringOnly));
}

export function trackHint(id: TrackId): string {
  const found = TRACKS.find((t) => t.id === id);
  return found?.hint ?? TRACKS[0]?.hint ?? "";
}

export function isTrackId(value: unknown): value is TrackId {
  return TRACKS.some((t) => t.id === value);
}

const TRACK_ASK: Record<TrackId, string> = {
  mixed:
    "Mix the set: 2 data-structures/algorithms problems, 1 system or component design question, 1 core CS question (OS, DBMS, networks or OOP) and 1 behavioral question.",
  dsa: "Every question must be a data-structures/algorithms problem the candidate can solve while talking through it. State the input, the expected output and one example. Ask for time and space complexity.",
  "system-design":
    "Every question must be a system or component design question with real constraints (traffic, data size, latency). Ask the candidate to justify trade-offs.",
  "core-cs":
    "Every question must test core CS fundamentals: operating systems, DBMS and SQL, computer networks, or object-oriented design. Ask for concrete examples.",
  technical:
    "Every question must test the practical tools and fundamentals this role uses day to day. Ask for concrete examples from real work.",
  domain:
    "Every question must put the candidate in a realistic scenario from this role's domain and ask what they would do, step by step.",
  coding:
    "Every question must be a Data Analyst coding exercise: mix SQL (joins, aggregation, window functions) and Python/pandas (cleaning, grouping, missing values). Include a small table schema or sample dataset and expected output. Ask the candidate to write a query or code, explain the result and handle duplicates, nulls or other edge cases. Avoid generic algorithm puzzles.",
  whiteboard:
    "Every question must be a Data Analyst whiteboard case: defining business metrics, investigating a metric change, planning an A/B test or choosing a visualization. Give a concrete business scenario and constraints. Ask the candidate to explain assumptions, outline the analysis step by step, discuss statistical reasoning and trade-offs, and recommend a business action. No executable code or drawing tool is required; accept a written explanation.",
  behavioral:
    "Every question must be behavioral, aimed at the candidate's real experience: ownership, a mistake or setback, disagreement with a teammate, a missed deadline, learning something fast. Ask for the STAR structure.",
};

const GENERAL_MIXED_ASK =
  "Mix the set: 1 warm-up about their experience, 1 technical fundamentals question, 1 realistic domain scenario, 1 tools-or-process question and 1 behavioral question.";

const ANALYST_MIXED_ASK =
  "Mix the set: 2 Data Analyst coding exercises (1 SQL query and 1 Python/pandas task with sample data and expected output), 2 whiteboard business cases (metrics and experiment design), and 1 behavioral question about communicating insights to stakeholders using STAR.";

const ANALYST_BEHAVIORAL_ASK =
  "Every question must be a Data Analyst behavioral question about real experience: communicating insights to stakeholders, challenging a misleading metric, resolving conflicting business requests, discovering a data-quality mistake or influencing a decision. Ask for the STAR structure and a measurable business impact; do not ask for code or a hypothetical analysis case.";

export function buildQuestionPrompt(role: string, level: string, track: TrackId, study?: Study): string {
  const analyst = isDataAnalystRole(role);
  const ask = track === "mixed"
    ? analyst ? ANALYST_MIXED_ASK : !isEngineeringRole(role) ? GENERAL_MIXED_ASK : TRACK_ASK.mixed
    : analyst && track === "behavioral" ? ANALYST_BEHAVIORAL_ASK : TRACK_ASK[track];
  return [
    `Role: ${role} (${level}). Focus area: ${track.replace("-", " ")}.`,
    studyGuidance(study),
    ask,
    `Write exactly ${QUESTION_COUNT} interview questions a real ${level} ${role} interviewer would ask.`,
    analyst && track === "coding"
      ? "Keep each exercise short enough to write and explain a solution in 5-10 minutes."
      : "Questions must be answerable out loud in 2-4 minutes each; keep them short and specific.",
    `JSON shape: {"questions": string[] with exactly ${QUESTION_COUNT} items}`,
  ].join("\n");
}

export function buildFeedbackPrompt(input: {
  role: string;
  level: string;
  track: TrackId;
  question: string;
  answer: string;
  study?: Study | undefined;
}): string {
  const judge = isEngineeringRole(input.role)
    ? "correctness, edge cases, complexity or trade-off analysis, and how clearly it was communicated"
    : "accuracy, practical judgement, structure, and how clearly it was communicated";
  const roundCriteria = isDataAnalystRole(input.role)
    ? input.track === "coding"
      ? "Evaluate SQL or Python/pandas correctness, joins and aggregation, nulls and duplicates, expected output and efficiency. The stronger answer must include a concrete query or code solution."
      : input.track === "whiteboard"
        ? "Evaluate metric definitions, assumptions, analysis steps, statistical reasoning, experiment validity, trade-offs and the business recommendation. Accept a written whiteboard explanation without code or a drawing."
        : input.track === "behavioral"
          ? "Evaluate STAR structure, stakeholder communication, ownership, and measurable business impact. Never invent the candidate's experience; frame the stronger answer as an illustrative example."
          : "Evaluate the relevant coding, whiteboard or behavioral skills for this Data Analyst question."
    : "";
  return [
    `Candidate is interviewing for a ${input.level} ${input.role} role. Focus area: ${input.track.replace("-", " ")}.`,
    studyGuidance(input.study),
    input.study ? "Grade against this student's education stage, not an experienced professional; do not invent work history in the illustrative stronger answer." : "",
    `Question: ${input.question}`,
    `Candidate answer: ${input.answer}`,
    `Judge the answer the way a senior ${input.role} interviewer would: ${judge}.`,
    roundCriteria,
    "If the answer is off topic, empty or refuses to attempt it, score 1-3 and say exactly what was missing.",
    'JSON shape: {"score": number 1-10, "strengths": string[] max 3, "improvements": string[] max 3, "betterAnswer": string short model answer a strong candidate would give}',
  ].join("\n");
}

export function buildRoundSummaryPrompt(test: { job_role: string; questions: string[]; attempts: Record<string, { answer: string; feedback: { score: number; improvements: string[]; strengths: string[] } }> }): string {
  return [
    `Analyze this completed five-question ${test.job_role} interview.`,
    ...test.questions.map((question, i) => JSON.stringify({ question, attempt: test.attempts[String(i)] })),
    "Identify conceptsToCover (missing knowledge demonstrated by answers) and conceptsToImprove (partly understood concepts needing practice). Separate these categories; do not invent unsupported weaknesses. Give evidence from the answers and one concrete practice task per concept. Include demonstrated strengths. Do not claim improvement over time without evidence from prior attempts.",
    'JSON shape: {"strengths": string[] max 5, "conceptsToCover": [{"concept": string, "reason": string, "practice": string}] max 5, "conceptsToImprove": [{"concept": string, "reason": string, "practice": string}] max 5}',
  ].join("\n");
}
