import { describe, expect, it } from "vitest";
import { yearsForDegree, validStudy, roleSuggestions, studyGuidance } from "@/lib/study";
import { buildQuestionPrompt, buildFeedbackPrompt } from "@/lib/interview-tracks";
describe("Education and role selection", () => {
  it("offers BTech years 1, 2, 3 and 4", () => { expect(yearsForDegree("BTech")).toEqual([1, 2, 3, 4]); expect(validStudy({ degree: "BTech", year: 5 })).toBe(false); });
  it.each(["MTech", "MBA"] as const)("offers two years for %s", (degree) => { expect(yearsForDegree(degree)).toEqual([1, 2]); });
  it("changes BTech difficulty between first and final year", () => { expect(studyGuidance({ degree: "BTech", year: 1 })).toContain("Introductory fundamentals"); expect(studyGuidance({ degree: "BTech", year: 4 })).toContain("Placement-ready"); });
  it("passes study stage into question generation", () => { expect(buildQuestionPrompt("SDE", "Junior", "dsa", { degree: "BTech", year: 2 })).toContain("BTech, year 2"); });
  it("passes study stage into feedback", () => { expect(buildFeedbackPrompt({ role: "Consultant", level: "Junior", track: "mixed", question: "A case", answer: "My answer", study: { degree: "MBA", year: 1 } })).toContain("MBA, year 1"); });
  it("updates suggestions with every letter, not just preset roles", () => { expect(roleSuggestions("f")).toContain("Frontend Developer"); expect(roleSuggestions("fi")).toContain("Financial Analyst"); expect(roleSuggestions("fin")).not.toContain("Frontend Developer"); expect(roleSuggestions("pharm")).toEqual(["Pharmacist"]); });
  it("allows unmatched custom roles", () => { expect(roleSuggestions("Space Botanist")).toEqual([]); expect(buildQuestionPrompt("Space Botanist", "Intern", "mixed")).toContain("Space Botanist"); });
});