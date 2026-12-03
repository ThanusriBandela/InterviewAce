import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "InterviewAce — Your Interview Practice Account" },
    { name: "description", content: "Join InterviewAce for AI interview questions tailored to your degree, study year and chosen job role." },
    { property: "og:title", content: "InterviewAce — Your Interview Practice Account" },
    { property: "og:description", content: "Personalized student interview practice for any career." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }), component: AuthPage,
});
