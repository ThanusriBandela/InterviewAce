import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
export const Route = createFileRoute("/auth")({ head: () => ({ meta: [{ title: "Sign in — InterviewAce" }, { name: "description", content: "Sign in or create your InterviewAce account." }, { property: "og:title", content: "Sign in — InterviewAce" }, { property: "og:description", content: "Your interview practice account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: AuthPage });
