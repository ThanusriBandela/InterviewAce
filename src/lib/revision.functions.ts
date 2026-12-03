import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { revisionSchema, summarySchema, canAnalyze } from "./revision";
import { buildRoundSummaryPrompt } from "./interview-tracks";
import { askGroq } from "./groq.server";

const idSchema = z.object({ id: z.string().uuid() });
export const listRevisionTests = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.from("revision_tests").select("id,job_role,experience_level,focus_area,questions,attempts,summary,created_at").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error("Couldn't load your revision tests.");
  return z.array(revisionSchema).parse(data);
});
export const getRevisionTest = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).inputValidator((d) => idSchema.parse(d)).handler(async ({ data, context }) => {
  const { data: row, error } = await context.supabase.from("revision_tests").select("id,job_role,experience_level,focus_area,questions,attempts,summary,created_at").eq("id", data.id).eq("user_id", context.userId).single();
  if (error) throw new Error("This revision test is unavailable.");
  return revisionSchema.parse(row);
});
export const retakeRevisionTest = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d) => idSchema.parse(d)).handler(async ({ data, context }) => {
  const { data: old, error } = await context.supabase.from("revision_tests").select("job_role,experience_level,focus_area,questions").eq("id", data.id).eq("user_id", context.userId).single();
  if (error || !old) throw new Error("This revision test is unavailable.");
  const { data: row, error: saveError } = await context.supabase.from("revision_tests").insert({ ...old, user_id: context.userId }).select("id").single();
  if (saveError || !row) throw new Error("Couldn't start this revision test.");
  return { id: row.id };
});
export const analyzeRevisionTest = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d) => idSchema.parse(d)).handler(async ({ data, context }) => {
  const { data: row, error } = await context.supabase.from("revision_tests").select("id,job_role,experience_level,focus_area,questions,attempts,summary,created_at").eq("id", data.id).eq("user_id", context.userId).single();
  if (error) throw new Error("Couldn't load your answers.");
  const test = revisionSchema.parse(row);
  if (!canAnalyze(test.attempts)) throw new Error("Answer all five questions before requesting an improvement plan.");
  if (test.summary) return { summary: test.summary, error: null };
  try {
    const apiKey = process.env["GROQ_API_KEY"];
    if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");
    const raw = await askGroq(apiKey, "You are an encouraging interview coach. Analyze only the actual answers and evidence provided. Return JSON only.", buildRoundSummaryPrompt(test), process.env["GROQ_MODEL"]);
    const summary = summarySchema.parse(JSON.parse(raw));
    const { error: saveError } = await context.supabase.from("revision_tests").update({ summary }).eq("id", data.id).eq("user_id", context.userId);
    if (saveError) throw saveError;
    return { summary, error: null };
  } catch (err) { console.error(err); return { summary: null, error: "Couldn't prepare your improvement plan. Your answers are saved; please try again." }; }
});