import { z } from "zod";
import { isTrackId, type TrackId } from "./interview-tracks";

export const feedbackSchema = z.object({ score: z.number().min(1).max(10), strengths: z.array(z.string()), improvements: z.array(z.string()), betterAnswer: z.string() });
export type Feedback = z.infer<typeof feedbackSchema>;
export const attemptSchema = z.object({ answer: z.string().min(1), feedback: feedbackSchema });
export type Attempt = z.infer<typeof attemptSchema>;
export const attemptsSchema = z.record(z.string(), attemptSchema);
export const summarySchema = z.object({ strengths: z.array(z.string()).max(5), conceptsToCover: z.array(z.object({ concept: z.string(), reason: z.string(), practice: z.string() })).max(5), conceptsToImprove: z.array(z.object({ concept: z.string(), reason: z.string(), practice: z.string() })).max(5) });
export type RoundSummary = z.infer<typeof summarySchema>;
export const revisionSchema = z.object({ id: z.string().uuid(), job_role: z.string(), experience_level: z.string(), focus_area: z.custom<TrackId>(isTrackId), questions: z.array(z.string()).length(5), attempts: attemptsSchema, summary: summarySchema.nullable(), created_at: z.string() });
export type RevisionTest = z.infer<typeof revisionSchema>;
export function completedCount(attempts: Record<string, Attempt>): number {
  return [0, 1, 2, 3, 4].filter((i) => Boolean(attempts[String(i)]?.answer.trim())).length;
}
export function canAnalyze(attempts: Record<string, Attempt>): boolean { return completedCount(attempts) === 5; }