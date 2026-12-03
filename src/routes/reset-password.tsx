import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/components/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/reset-password")({ head: () => ({ meta: [{ title: "Reset password — InterviewAce" }, { name: "description", content: "Set a new password for your InterviewAce account." }, { property: "og:title", content: "Reset password — InterviewAce" }, { property: "og:description", content: "Recover access to your interview practice account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }), component: ResetPassword });
function ResetPassword() {
  const { user, ready } = useAccount();
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => { setRecovery(window.location.hash.includes("type=recovery")); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError("");
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message); else setDone(true);
  }
  return <main className="min-h-screen bg-background px-5 py-12"><div className="mx-auto max-w-sm"><h1 className="font-display text-3xl font-bold">Set a new password</h1>
    {done ? <div className="mt-5 space-y-4"><p role="status" className="text-primary">Your password has been updated.</p><Button asChild><Link to="/practice">Continue to interview</Link></Button></div>
      : !ready ? <p role="status" className="mt-5">Checking your reset link…</p>
      : !recovery || !user ? <div className="mt-5 space-y-4"><p role="alert">This reset link is missing or expired. Request a new link.</p><Button asChild><Link to="/auth">Back to sign in</Link></Button></div>
      : <form onSubmit={submit} className="mt-5 space-y-4"><label className="block">New password<Input aria-label="New password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></label><label className="block">Confirm password<Input aria-label="Confirm password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>{error && <p role="alert" className="text-destructive">{error}</p>}<Button disabled={busy} type="submit">{busy ? "Saving…" : "Update password"}</Button></form>}
  </div></main>;
}
