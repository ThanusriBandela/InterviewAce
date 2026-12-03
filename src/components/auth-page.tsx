import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "@/components/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, GraduationCap } from "lucide-react";
export function AuthPage() {
  const { user, ready } = useAccount();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) { void navigate({ to: "/reset-password", replace: true }); return; }
    if (ready && user) void navigate({ to: "/practice", replace: true });
  }, [ready, user, navigate]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMessage("If an account exists for this email, a password reset link will arrive shortly.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (data.session) await navigate({ to: "/practice", replace: true });
        else setMessage("Check your email and confirm your account before signing in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/practice", replace: true });
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to continue. Please try again."); }
    finally { setBusy(false); }
  }
  async function social(provider: "google") {
    setBusy(true); setError("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } });
      if (error) setError(error.message);
    } catch { setError("Sign-in couldn't finish. Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-hero px-5 py-8 font-sans sm:py-12">
    <div className="mx-auto max-w-sm">
      <div className="mb-7 text-center"><GraduationCap className="mx-auto mb-3 size-9 text-primary" /><h1 className="font-display text-4xl font-bold">Interview<span className="text-primary">Ace</span></h1></div>
      <h2 className="font-display text-2xl font-semibold">{mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password"}</h2>
      {mode !== "forgot" && <div className="mt-5 flex gap-2"><Button className="flex-1" variant={mode === "signin" ? "default" : "secondary"} onClick={() => { setMode("signin"); setMessage(""); setError(""); }}>Sign in</Button><Button className="flex-1" variant={mode === "signup" ? "default" : "secondary"} onClick={() => { setMode("signup"); setMessage(""); setError(""); }}>Create account</Button></div>}
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block text-sm">Email<Input className="mt-1" aria-label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {mode !== "forgot" && <label className="block text-sm">Password<div className="relative mt-1"><Input aria-label="Password" className="pr-12" type={show ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /><Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</Button></div></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{message && <p role="status" className="text-sm text-primary">{message}</p>}
        <Button className="w-full" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</Button>
      </form>
      <Button className="mt-2 px-0" variant="link" onClick={() => { setMode(mode === "forgot" ? "signin" : "forgot"); setError(""); setMessage(""); }}>{mode === "forgot" ? "Back to sign in" : "Forgot password?"}</Button>
      {mode !== "forgot" && <div className="mt-4 space-y-3 border-t border-border pt-5">
        <Button variant="outline" className="google-signin w-full" disabled={busy} onClick={() => social("google")}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google</Button>
      </div>}
    </div>
  </main>;
}
