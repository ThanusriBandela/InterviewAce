import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DEGREES, validStudy } from "./study";
import { feedbackSchema, attemptsSchema, revisionSchema, type Feedback } from "./revision";
export type { Feedback } from "./revision";
import { askGroq } from "./groq.server";
import {
  buildFeedbackPrompt,
  buildQuestionPrompt,
  DEFAULT_TRACK,
  isTrackId,
  QUESTION_COUNT,
  trackHint,
  type TrackId,
} from "./interview-tracks";

const trackSchema = z.custom<TrackId>((v) => isTrackId(v), "Unknown focus area");
// Optional so the current UI keeps working if it hasn't picked a focus yet.
const trackField = trackSchema.default(DEFAULT_TRACK);
const studyField = z.object({ degree: z.enum(DEGREES), year: z.number().int() }).refine(validStudy, "Select a valid study year").optional();

export const getQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ role: z.string().trim().min(2).max(100), level: z.string().max(30), track: trackField, study: studyField, previousTestId: z.string().uuid().optional() })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    try {
      let previousQuestions: string[] = [];
      if (data.previousTestId) {
        const { data: previous } = await context.supabase.from("revision_tests").select("questions").eq("id", data.previousTestId).eq("user_id", context.userId).single();
        if (previous) previousQuestions = z.array(z.string()).parse(previous.questions);
      }
      const apiKey = process.env["GROQ_API_KEY"];
      if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");
      const raw = await askGroq(
        apiKey,
        `You are a senior ${data.role} interviewer at a product company. You write realistic interview questions for a ${data.level} candidate. Never answer the questions yourself.`,
        buildQuestionPrompt(data.role, data.level, data.track, data.study) + (previousQuestions.length ? `\nGive different questions from this previous set: ${JSON.stringify(previousQuestions)}` : ""),
        process.env["GROQ_MODEL"],
      );
      const parsed = z.object({ questions: z.array(z.string().min(5)).length(QUESTION_COUNT) }).parse(JSON.parse(raw));
      const { data: saved, error: saveError } = await context.supabase.from("revision_tests").insert({ user_id: context.userId, job_role: data.role, experience_level: data.level, focus_area: data.track, questions: parsed.questions }).select("id").single();
      if (saveError || !saved) throw new Error("Couldn't save your revision questions.");
      return {
        testId: saved.id,
        questions: parsed.questions.slice(0, QUESTION_COUNT),
        hint: trackHint(data.track),
        error: null,
      };
    } catch (e) {
      console.error(e);
      return { testId: null, questions: [] as string[], hint: "", error: "Couldn't create and save questions. Please try again." };
    }
  });

export const reviewAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        role: z.string().max(100),
        level: z.string().max(30),
        track: trackField,
        study: studyField,
        testId: z.string().uuid(),
        questionIndex: z.number().int().min(0).max(4),
        question: z.string().max(10000),
        answer: z.string().min(1).max(5000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    try {
      const { data: row, error } = await context.supabase.from("revision_tests").select("id,job_role,experience_level,focus_area,questions,attempts,summary,created_at").eq("id", data.testId).eq("user_id", context.userId).single();
      if (error) throw new Error("Couldn't load your saved question.");
      const test = revisionSchema.parse(row);
      const question = test.questions[data.questionIndex];
      if (!question) throw new Error("Question not found.");
      const apiKey = process.env["GROQ_API_KEY"];
      if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");
      const raw = await askGroq(
        apiKey,
        "You are a fair, encouraging interview coach. Give specific, honest feedback in plain words.",
        buildFeedbackPrompt({ ...data, role: test.job_role, level: test.experience_level, track: test.focus_area, question }),
        process.env["GROQ_MODEL"],
      );
      const fb = feedbackSchema.parse(JSON.parse(raw)) as Feedback;
      const attempts = attemptsSchema.parse({ ...test.attempts, [String(data.questionIndex)]: { answer: data.answer, feedback: fb } });
      const { error: saveError } = await context.supabase.from("revision_tests").update({ attempts, summary: null }).eq("id", data.testId).eq("user_id", context.userId);
      if (saveError) throw new Error("Couldn't save your answer.");
      return {
        feedback: {
          ...fb,
          strengths: fb.strengths.slice(0, 3),
          improvements: fb.improvements.slice(0, 3),
        } as Feedback,
        error: null,
      };
    } catch (e) {
      console.error(e);
      return { feedback: null as Feedback | null, error: "Couldn't review your answer. Please try again." };
    }
  });
