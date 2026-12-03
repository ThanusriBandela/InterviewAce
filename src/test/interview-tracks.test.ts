import { describe, expect, it } from "vitest";

import {
  buildFeedbackPrompt,
  buildQuestionPrompt,
  DEFAULT_ROLE,
  isEngineeringRole,
  isDataAnalystRole,
  isTrackId,
  QUESTION_COUNT,
  trackHint,
  tracksForRole,
} from "@/lib/interview-tracks";

describe("SDE interview config", () => {
  it("opens on the SDE role", () => {
    expect(DEFAULT_ROLE).toBe("SDE");
  });

  it("asks for five questions and names the role and level", () => {
    const p = buildQuestionPrompt("SDE", "Junior", "mixed");
    expect(p).toContain("SDE");
    expect(p).toContain("Junior");
    expect(p).toContain(`exactly ${QUESTION_COUNT} interview questions`);
  });

  it("makes DSA questions demand complexity analysis", () => {
    const p = buildQuestionPrompt("SDE", "Mid-level", "dsa");
    expect(p).toContain("time and space complexity");
    expect(p).not.toContain("behavioral");
  });

  it("makes system-design questions demand trade-offs", () => {
    const p = buildQuestionPrompt("SDE", "Senior", "system-design");
    expect(p).toContain("trade-offs");
    expect(p).toContain("constraints");
  });

  it("asks behavioral candidates for the STAR structure", () => {
    const p = buildQuestionPrompt("SDE", "Junior", "behavioral");
    expect(p).toContain("STAR");
    expect(p).toContain("behavioral");
  });

  it("keeps SDE rounds unchanged", () => {
    const sde = tracksForRole("SDE").map((t) => t.id);
    expect(sde).toEqual(["mixed", "dsa", "system-design", "core-cs", "behavioral"]);

  });

  it("gives Data Analyst its own coding, whiteboard and behavioral rounds", () => {
    expect(tracksForRole("Data Analyst").map((t) => t.id)).toEqual(["mixed", "coding", "whiteboard", "behavioral"]);
  });

  it("keeps other non-engineering roles on technical and domain rounds", () => {
    expect(tracksForRole("Product Manager").map((t) => t.id)).toEqual(["mixed", "technical", "domain", "behavioral"]);
  });

  it("supports an arbitrary typed job role in questions and feedback", () => {
    expect(buildQuestionPrompt("Registered Nurse", "Senior", "domain")).toContain("Registered Nurse");
    expect(buildFeedbackPrompt({ role: "Registered Nurse", level: "Senior", track: "domain", question: "How would you prioritize patients?", answer: "I would assess urgency." })).toContain("senior Registered Nurse interviewer");
    expect(tracksForRole("Registered Nurse").map((t) => t.id)).toEqual(["mixed", "technical", "domain", "behavioral"]);
  });

  it("recognizes typed Data Analyst role names", () => {
    expect(isDataAnalystRole(" Senior DATA ANALYST ")).toBe(true);
    expect(isDataAnalystRole("Data Engineer")).toBe(false);
  });

  it("asks analyst coding questions for SQL and Python with expected output", () => {
    const p = buildQuestionPrompt("Data Analyst", "Junior", "coding");
    expect(p).toContain("SQL");
    expect(p).toContain("Python/pandas");
    expect(p).toContain("expected output");
    expect(isTrackId("coding")).toBe(true);
  });

  it("asks analyst whiteboard cases for metrics and experiments", () => {
    const p = buildQuestionPrompt("Data Analyst", "Junior", "whiteboard");
    expect(p).toContain("business metrics");
    expect(p).toContain("A/B test");
    expect(p).toContain("No executable code or drawing tool is required");
    expect(isTrackId("whiteboard")).toBe(true);
  });

  it("asks analyst behavioral questions about stakeholders and business impact", () => {
    const p = buildQuestionPrompt("Data Analyst", "Junior", "behavioral");
    expect(p).toContain("stakeholders");
    expect(p).toContain("STAR");
    expect(p).toContain("measurable business impact");
  });

  it("mixes all three analyst round types", () => {
    const p = buildQuestionPrompt("Data Analyst", "Junior", "mixed");
    expect(p).toContain("2 Data Analyst coding exercises");
    expect(p).toContain("2 whiteboard business cases");
    expect(p).toContain("1 behavioral question");
  });

  it.each([
    ["coding", "SQL or Python/pandas correctness"],
    ["whiteboard", "experiment validity"],
    ["behavioral", "STAR structure"],
  ] as const)("grades analyst %s answers using the matching criteria", (track, criteria) => {
    const p = buildFeedbackPrompt({ role: "Data Analyst", level: "Junior", track, question: "Describe your approach.", answer: "I would validate the source data." });
    expect(p).toContain(criteria);
  });

  it("keeps a non-engineering mixed round free of algorithm problems", () => {
    const p = buildQuestionPrompt("Product Manager", "Junior", "mixed");
    expect(p).not.toContain("data-structures/algorithms");
    expect(p).toContain("domain scenario");
  });

  it("judges engineering answers on correctness and complexity", () => {
    const eng = buildFeedbackPrompt({
      role: "SDE",
      level: "Junior",
      track: "dsa",
      question: "Explain database indexing.",
      answer: "I don't know",
    });
    expect(eng).toContain("edge cases");
    expect(eng).toContain("score 1-3");

    const nonEng = buildFeedbackPrompt({
      role: "Data Analyst",
      level: "Junior",
      track: "domain",
      question: "A report looks wrong. What do you do?",
      answer: "I don't know",
    });
    expect(nonEng).toContain("practical judgement");
    expect(nonEng).not.toContain("edge cases");
  });

  it("detects engineering roles by name", () => {
    expect(isEngineeringRole("SDE")).toBe(true);
    expect(isEngineeringRole("Frontend Developer")).toBe(true);
    expect(isEngineeringRole("Data Analyst")).toBe(false);
  });

  it("rejects unknown focus areas and falls back to the mixed hint", () => {
    expect(isTrackId("dsa")).toBe(true);
    expect(isTrackId("cooking")).toBe(false);
    expect(trackHint("cooking" as never)).toBe(trackHint("mixed"));
  });
});
