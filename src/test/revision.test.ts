import { expect, it } from "vitest";
import { canAnalyze, completedCount, type Attempt } from "@/lib/revision";
const answer: Attempt = { answer: "An attempted answer", feedback: { score: 5, strengths: [], improvements: [], betterAnswer: "Example" } };
it("shows a round analysis only after five distinct attempted questions", () => {
  const four = { "0": answer, "1": answer, "2": answer, "3": answer };
  expect(canAnalyze(four)).toBe(false);
  expect(canAnalyze({ ...four, "4": answer })).toBe(true);
});
it("repeated attempts on the same question do not count as five questions", () => {
  expect(completedCount({ "0": answer })).toBe(1);
  expect(canAnalyze({ "0": answer })).toBe(false);
});
it("blank answers and unrelated question numbers cannot unlock analysis", () => {
  expect(canAnalyze({ "0": answer, "1": answer, "2": answer, "3": answer, "4": { ...answer, answer: " " }, "5": answer })).toBe(false);
});