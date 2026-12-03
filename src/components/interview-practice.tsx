import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { getQuestions, reviewAnswer, type Feedback } from "@/lib/interview.functions";
import {
  DEFAULT_LEVEL,
  DEFAULT_ROLE,
  DEFAULT_TRACK,
  LEVELS,
  trackHint,
  tracksForRole,
  type TrackId,
} from "@/lib/interview-tracks";
import { Button } from "@/components/ui/button";
import { RoleInput } from "@/components/role-input";
import { DEGREES, yearsForDegree, type Degree, type Study } from "@/lib/study";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/components/account-provider";
import { LogOut, GraduationCap } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { analyzeRevisionTest } from "@/lib/revision.functions";
import { type RevisionTest, type RoundSummary } from "@/lib/revision";
import { BookOpen, Plus } from "lucide-react";
type ReviewInput = { data: { role: string; level: string; track: TrackId; study: Study; testId: string; questionIndex: number; question: string; answer: string } };

export function InterviewPractice({ savedTest }: { savedTest?: RevisionTest }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAccount();
  const [degree, setDegree] = useState<Degree>("BTech");
  const [year, setYear] = useState<number | null>(null);
  const [studyReady, setStudyReady] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [testId, setTestId] = useState<string | null>(null);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [round, setRound] = useState<{ role: string; level: string; track: TrackId; study: Study } | null>(null);
  async function signOut() {
    setSigningOut(true); setAccountError("");
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { setAccountError("Couldn't sign out. Please try again."); setSigningOut(false); return; }
    await navigate({ to: "/auth", replace: true });
  }
  const [role, setRole] = useState(savedTest?.job_role ?? DEFAULT_ROLE);
  const [level, setLevel] = useState(savedTest?.experience_level ?? DEFAULT_LEVEL);
  const [track, setTrack] = useState<TrackId>(savedTest?.focus_area ?? DEFAULT_TRACK);
  const [questions, setQuestions] = useState<string[]>([]);
  const [hint, setHint] = useState("");
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [results, setResults] = useState<Record<number, Feedback>>({});
  const questionPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (questions.length) questionPanel.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [questions]);

  const available = tracksForRole(role);
  const activeTrack: TrackId = available.some((t) => t.id === track) ? track : DEFAULT_TRACK;

  const fetchQ = useServerFn(getQuestions);
  const review = useServerFn(reviewAnswer);
  const analyze = useServerFn(analyzeRevisionTest);
  const summaryMut = useMutation({ mutationFn: analyze, retry: false, onSuccess: (r) => { setSummary(r.summary); void queryClient.invalidateQueries({ queryKey: ["revision-tests"] }); } });
  const qMut = useMutation({
    mutationFn: fetchQ,
    retry: false,
    onSuccess: (r) => {
      setQuestions(r.questions);
      setTestId(r.testId);
      setSummary(null);
      setDrafts({});
      rMut.reset();
      summaryMut.reset();
      setHint(r.hint);
      setIdx(0);
      setAnswer("");
      setResults({});
      void queryClient.invalidateQueries({ queryKey: ["revision-tests"] });
    },
  });
  const rMut = useMutation({
    mutationFn: (input: ReviewInput) => review(input),
    retry: false,
    onSuccess: (r, variables) => {
      const feedback = r.feedback;
      if (feedback) {
        const next = { ...results, [variables.data.questionIndex]: feedback };
        setResults(next);
        setSummary(null);
        if (Object.keys(next).length === 5) summaryMut.mutate({ data: { id: variables.data.testId } });
        void queryClient.invalidateQueries({ queryKey: ["revision-tests"] });
      }
    },
  });

  const current = questions[idx];
  const fb = results[idx];
  const scores = Object.values(results).map((f) => f.score);
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;

  const start = (more = false) => {
    if (!year || !studyReady) return;
    const config = { role: role.trim(), level, track: activeTrack, study: { degree, year } };
    setRound(config);
    if (savedTest && !more) {
      setRound({ ...config, role: savedTest.job_role, level: savedTest.experience_level, track: savedTest.focus_area });
      setQuestions(savedTest.questions); setTestId(savedTest.id); setResults({}); setAnswer(""); setIdx(0); setSummary(null); setDrafts({});
      return;
    }
    qMut.mutate({ data: { ...config, ...(more && testId ? { previousTestId: testId } : {}) } });
  };
  const sendForReview = () => {
    if (!current || !round || !testId) return;
    rMut.mutate({ data: { ...round, testId, questionIndex: idx, question: current, answer } });
  };
  const goto = (i: number) => {
    setIdx(i);
    setAnswer(drafts[i] ?? "");
  };

  return (
    <main className="min-h-screen bg-hero font-sans">
      <div className="mx-auto max-w-4xl px-5 py-6">
        <div className="mb-6 flex items-center justify-end gap-3">
          <Button asChild variant="ghost" size="sm"><Link to="/revision"><BookOpen />Quick revision</Link></Button>
          <span className="max-w-56 truncate text-xs text-muted-foreground">{user?.email}</span>
          <Button variant="outline" size="sm" onClick={signOut} disabled={signingOut}><LogOut />{signingOut ? "Signing out…" : "Sign out"}</Button>
        </div>
        {accountError && <p role="alert" className="text-destructive">{accountError}</p>}
        <header className="text-center">
          <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            Groq-powered interview practice
          </span>
          <h1 className="mt-5 font-display text-5xl font-bold tracking-tight sm:text-6xl">
            Interview<span className="text-primary">Ace</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Your next interview starts here.
          </p>
        </header>

        <section className="mt-8 border-b border-border pb-6">
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold"><GraduationCap className="text-primary" />Your studies</h2>
          {!studyReady ? <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-sm text-muted-foreground">Degree</span>{DEGREES.map((d) => <Button key={d} size="sm" variant={degree === d ? "default" : "secondary"} aria-pressed={degree === d} onClick={() => { setDegree(d); setYear(null); }}>{d}</Button>)}</div>
            <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-sm text-muted-foreground">Year of study</span>{yearsForDegree(degree).map((y) => <Button key={y} size="sm" variant={year === y ? "default" : "secondary"} aria-pressed={year === y} onClick={() => setYear(y)}>Year {y}</Button>)}</div>
            <Button disabled={!year} onClick={() => setStudyReady(true)}>Continue</Button>
          </div> : <div className="flex items-center justify-between gap-3"><p className="text-muted-foreground">{degree} · Year {year}</p><Button variant="outline" size="sm" disabled={qMut.isPending || rMut.isPending} onClick={() => { setStudyReady(false); setQuestions([]); setResults({}); setAnswer(""); }}>Change studies</Button></div>}
        </section>

        {studyReady && <section className="mt-6 space-y-5 pb-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="text-sm text-muted-foreground">Job role
              <RoleInput value={role} onChange={setRole} />
            </label>
            <Button disabled={qMut.isPending || rMut.isPending || summaryMut.isPending || role.trim().length < 2} onClick={() => start()}>
              {qMut.isPending ? "Preparing…" : savedTest ? "Start revision test" : "Start interview"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-xs uppercase tracking-wider text-muted-foreground">Level</span>
            {LEVELS.map((l) => (
              <Button key={l} size="sm" variant={l === level ? "default" : "secondary"} aria-pressed={l === level} onClick={() => setLevel(l)}>
                {l}
              </Button>
            ))}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs uppercase tracking-wider text-muted-foreground">Focus</span>
              {available.map((t) => (
                <Button
                  key={t.id}
                  size="sm"
                  variant={t.id === activeTrack ? "default" : "secondary"}
                  aria-pressed={t.id === activeTrack}
                  onClick={() => setTrack(t.id)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{trackHint(activeTrack)}</p>
          </div>

          {qMut.data?.error && <p className="text-sm text-destructive">{qMut.data.error}</p>}
          {qMut.isPending && <p role="status" className="text-sm text-muted-foreground">Preparing your interview questions…</p>}
          {qMut.isError && <p role="alert" className="text-sm text-destructive">Couldn't load the interview questions. Please try Start interview again.</p>}
        </section>}

        {current && (
          <section className="mt-8 grid gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
            <aside className="space-y-2">
              {questions.map((_, i) => (
                <Button variant="ghost"
                  key={i}
                  disabled={qMut.isPending || rMut.isPending || summaryMut.isPending}
                  onClick={() => goto(i)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${i === idx ? "border-primary bg-secondary" : "border-border hover:bg-secondary"}`}
                >
                  <span>Question {i + 1}</span>
                  {results[i] && <span className="font-semibold text-primary">{results[i].score}/10</span>}
                </Button>
              ))}
              {avg && (
                <div className="rounded-lg bg-secondary p-3 text-center">
                  <div className="text-xs text-muted-foreground">Average score</div>
                  <div className="font-display text-3xl font-bold text-primary">{avg}</div>
                </div>
              )}
            </aside>

            <div ref={questionPanel} className="min-w-0 scroll-mt-5 rounded-2xl border border-border bg-card p-6">
              <p className="text-xs uppercase tracking-wider text-accent">
                Question {idx + 1} of {questions.length} · {tracksForRole(round?.role ?? role).find((t) => t.id === round?.track)?.label} · {round?.study.degree} year {round?.study.year}
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium">{current}</h2>
              {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
              <Textarea
                aria-label="Your answer"
                className="mt-5 min-h-40"
                placeholder="Type your answer as you would say it in the interview…"
                value={answer}
                maxLength={5000}
                onChange={(e) => { setAnswer(e.target.value); setDrafts((p) => ({ ...p, [idx]: e.target.value })); }}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <Button disabled={qMut.isPending || rMut.isPending || summaryMut.isPending || !answer.trim()} onClick={sendForReview}>
                  {rMut.isPending ? "Reviewing…" : "Get feedback"}
                </Button>
                {idx < questions.length - 1 && (
                  <Button disabled={qMut.isPending || rMut.isPending || summaryMut.isPending} variant="secondary" onClick={() => goto(idx + 1)}>
                    Next question
                  </Button>
                )}
              </div>
              {rMut.data?.error && <p className="mt-3 text-sm text-destructive">{rMut.data.error}</p>}
              {rMut.isError && <p role="alert" className="mt-3 text-sm text-destructive">Couldn't get feedback. Your answer is still here; please try again.</p>}

              {fb && (
                <div className="mt-6 space-y-4 border-t border-border pt-6">
                  <div className="font-display text-4xl font-bold text-primary">
                    {fb.score}
                    <span className="text-lg text-muted-foreground">/10</span>
                  </div>
                  <FbList title="What went well" items={fb.strengths} />
                  <FbList title="How to improve" items={fb.improvements} />
                  <div>
                    <h3 className="text-sm font-semibold">A stronger answer</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{fb.betterAnswer}</p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
        {current && <section className="mt-8 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">{Object.keys(results).length}/5 questions answered · Saved for quick revision</p>
          {summaryMut.isPending && <p role="status" className="mt-4 text-primary">Analyzing all five answers and preparing your concept plan…</p>}
          {(summaryMut.data?.error || summaryMut.isError) && <div className="mt-4"><p role="alert" className="text-destructive">{summaryMut.data?.error ?? "Couldn't analyze your answers. Please try again."}</p><Button className="mt-2" variant="outline" onClick={() => { if (testId) summaryMut.mutate({ data: { id: testId } }); }}>Retry analysis</Button></div>}
          {summary && <div className="mt-5 space-y-6"><h2 className="font-display text-2xl font-semibold">Your improvement plan</h2><FbList title="Demonstrated strengths" items={summary.strengths} />{([ ["Concepts to cover", summary.conceptsToCover], ["Concepts to improve", summary.conceptsToImprove] ] as const).map(([title, concepts]) => <div key={title}><h3 className="font-display text-xl font-medium">{title}</h3>{!concepts.length && <p className="mt-2 text-sm text-muted-foreground">No specific gaps identified in this round.</p>}<div className="mt-3 space-y-4">{concepts.map((c, i) => <div key={i} className="border-l-2 border-primary pl-4"><h4 className="font-semibold">{c.concept}</h4><p className="mt-1 text-sm text-muted-foreground">{c.reason}</p><p className="mt-2 text-sm">{c.practice}</p></div>)}</div></div>)}</div>}
          <Button className="mt-6" variant="outline" disabled={qMut.isPending || rMut.isPending || summaryMut.isPending} onClick={() => start(true)}><Plus />{qMut.isPending ? "Preparing…" : "Get more questions"}</Button>
        </section>}
      </div>
    </main>
  );
}

function FbList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
