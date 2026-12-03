import { createFileRoute } from "@tanstack/react-router";
import { InterviewPractice } from "@/components/interview-practice";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { revisionTestOptions } from "@/lib/revision-queries";
export const Route = createFileRoute("/_authenticated/practice")({
  validateSearch: (search) => z.object({ testId: z.string().uuid().optional() }).parse(search),
  loaderDeps: ({ search }) => ({ testId: search.testId }),
  loader: async ({ context, deps }) => { if (deps.testId) await context.queryClient.ensureQueryData(revisionTestOptions(deps.testId)); },
  head: () => ({ meta: [
    { title: "Practice Interviews — InterviewAce" },
    { name: "description", content: "Choose your degree, study year and job role for tailored AI interview rounds and feedback." },
    { property: "og:title", content: "Practice Interviews — InterviewAce" },
    { property: "og:description", content: "Interview rounds matched to your education and career goals." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }), component: PracticePage,
});
function PracticePage() {
  const { testId } = Route.useSearch();
  return testId ? <SavedPractice key={testId} id={testId} /> : <InterviewPractice key="new" />;
}
function SavedPractice({ id }: { id: string }) {
  const { data } = useSuspenseQuery(revisionTestOptions(id));
  return <InterviewPractice savedTest={data} />;
}
