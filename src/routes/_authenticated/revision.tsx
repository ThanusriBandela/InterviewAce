import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { revisionListOptions } from "@/lib/revision-queries";
import { retakeRevisionTest } from "@/lib/revision.functions";
import { completedCount } from "@/lib/revision";
import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw, BookOpen } from "lucide-react";
export const Route = createFileRoute("/_authenticated/revision")({
  head: () => ({ meta: [{ title: "Quick Revision Tests — InterviewAce" }, { name: "description", content: "Revisit saved interview questions, answers and concept improvement plans." }, { property: "og:title", content: "Quick Revision Tests — InterviewAce" }, { property: "og:description", content: "Your private interview revision library." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(revisionListOptions),
  component: RevisionPage,
});
function RevisionPage() {
  const { data: tests } = useSuspenseQuery(revisionListOptions);
  const navigate = useNavigate();
  const retake = useServerFn(retakeRevisionTest);
  const mutation = useMutation({ mutationFn: retake, onSuccess: (r) => navigate({ to: "/practice", search: { testId: r.id } }) });
  return <main className="min-h-screen bg-background px-5 py-8"><div className="mx-auto max-w-4xl">
    <Button asChild variant="outline"><Link to="/practice"><ArrowLeft />Interview practice</Link></Button>
    <h1 className="mt-7 flex items-center gap-3 font-display text-3xl font-bold"><BookOpen className="text-primary" />Quick revision tests</h1>
    {mutation.isError && <p role="alert" className="mt-4 text-destructive">Couldn't start the revision test. Please try again.</p>}
    {!tests.length && <p className="mt-6 text-muted-foreground">No saved questions yet.</p>}
    <div className="mt-6 grid gap-4 sm:grid-cols-2">{tests.map((test) => <article key={test.id} className="min-w-0 rounded-lg border border-border bg-card p-5">
      <h2 className="font-display text-xl font-semibold">{test.job_role}</h2><p className="mt-1 text-sm text-muted-foreground">{test.focus_area.replaceAll("-", " ")} · {completedCount(test.attempts)}/5 answered</p>
      <p className="mt-1 text-xs text-muted-foreground">{new Date(test.created_at).toLocaleDateString("en-GB", { timeZone: "UTC" })}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-4 text-sm text-muted-foreground">{test.questions.map((q, i) => <li key={i}><details><summary className="cursor-pointer text-foreground">{q}</summary>{test.attempts[String(i)] && <div className="mt-2 space-y-2"><p>Your answer: {test.attempts[String(i)]?.answer}</p><p>Score: {test.attempts[String(i)]?.feedback.score}/10</p><p>Model answer: {test.attempts[String(i)]?.feedback.betterAnswer}</p></div>}</details></li>)}</ol>
      {test.summary && <div className="mt-4 border-t border-border pt-3"><h3 className="font-semibold">Concepts to revise</h3><ul className="mt-2 list-disc pl-4 text-sm text-muted-foreground">{[...test.summary.conceptsToCover, ...test.summary.conceptsToImprove].map((c, i) => <li key={i}>{c.concept} — {c.practice}</li>)}</ul></div>}
      <Button className="mt-5" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { id: test.id } })}><RotateCcw />Retake test</Button>
    </article>)}</div>
  </div></main>;
}
