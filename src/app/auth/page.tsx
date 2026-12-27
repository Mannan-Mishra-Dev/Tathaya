"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  KeyRound,
} from "lucide-react";
import { trackAuthEvent } from "@/lib/analytics/gtag";

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted-foreground">Loading authentication...</div>}>
      <AuthPageContent />
    </Suspense>
  );
}

function AuthPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const defaultTab = searchParams.get("tab") === "register" ? "register" : "login";

  const [activeTab, setActiveTab] = useState<"login" | "register">(defaultTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Password strength calculations (TTH-AUTH-01 §3.1)
  const hasMinLength = password.length >= 10;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasLetter && hasNumber;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    const endpoint = activeTab === "login" ? "/api/auth/login" : "/api/auth/register";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          confirmPassword: activeTab === "register" ? confirmPassword : undefined,
          displayName: activeTab === "register" ? displayName : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Authentication failed.");
      }

      setSuccessMsg(activeTab === "login" ? "Signed in successfully!" : "Account created! Redirecting...");
      trackAuthEvent({ method: activeTab, role: json.user?.role || "registered" });
      setTimeout(() => {
        router.push(nextUrl);
        router.refresh();
      }, 700);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  // Authentic login helper using real credentials & server-side verification
  async function handleQuickLogin(demoEmail: string, demoPass: string) {
    setActiveTab("login");
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: demoPass }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Authentication failed.");
      }

      setSuccessMsg("Signed in successfully!");
      setTimeout(() => {
        router.push(demoEmail.includes("admin") ? "/admin" : nextUrl);
        router.refresh();
      }, 500);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 md:py-16">
      {/* Brand logo & title */}
      <div className="text-center space-y-2 mb-8">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded bg-primary text-primary-foreground shadow-sm">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {activeTab === "login" ? "Welcome back to Tathya" : "Create your Tathya account"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {activeTab === "login"
            ? "Sign in to access your complete check history and verified reporting features."
            : "Register for increased check limits (30/day) and cloud-synced fact verification history."}
        </p>
      </div>

      {/* Tabs */}
      <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
        <div className="flex border-b border-border text-xs font-semibold">
          <button
            onClick={() => {
              setActiveTab("login");
              setError(null);
            }}
            className={`flex-1 py-3 text-center transition-colors ${
              activeTab === "login"
                ? "border-b-2 border-primary bg-background text-foreground"
                : "bg-muted/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => {
              setActiveTab("register");
              setError(null);
            }}
            className={`flex-1 py-3 text-center transition-colors ${
              activeTab === "register"
                ? "border-b-2 border-primary bg-background text-foreground"
                : "bg-muted/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {activeTab === "register" && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground" htmlFor="display-name-input">
                  Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    id="display-name-input"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Researcher Name"
                    className="w-full rounded border border-input bg-background pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground" htmlFor="email-input">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  id="email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded border border-input bg-background pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground" htmlFor="password-input">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  id="password-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 10 characters (letter + number)"
                  className="w-full rounded border border-input bg-background pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Password meter for registration */}
            {activeTab === "register" && (
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground" htmlFor="confirm-password-input">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      id="confirm-password-input"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full rounded border border-input bg-background pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="rounded border bg-muted/20 p-2.5 text-[11px] space-y-1">
                  <div className="font-semibold text-foreground">Password Requirements:</div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span className={hasMinLength ? "text-emerald-700 dark:text-emerald-300 font-bold" : "text-muted-foreground"}>
                      {hasMinLength ? "✓" : "○"} At least 10 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span className={hasLetter ? "text-emerald-700 dark:text-emerald-300 font-bold" : "text-muted-foreground"}>
                      {hasLetter ? "✓" : "○"} At least one letter
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <span className={hasNumber ? "text-emerald-700 dark:text-emerald-300 font-bold" : "text-muted-foreground"}>
                      {hasNumber ? "✓" : "○"} At least one number
                    </span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || (activeTab === "register" && !isPasswordValid)}
              className="flex w-full items-center justify-center gap-2 rounded bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isLoading ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>{activeTab === "login" ? "Sign In" : "Create Account"}</span>
              )}
            </button>
          </form>

          {/* Test Environment Credential Helper (Authentic login via bcrypt) */}
          <div className="rounded border border-border/80 bg-muted/20 p-3 text-xs space-y-2 mt-4">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              <span>Test Account Logins (Real Auth Pipeline)</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Authenticates against seeded accounts using real bcrypt hashing and signed JWT sessions:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin("user@tathya.io", "UserPass123!")}
                disabled={isLoading}
                className="rounded border border-border bg-card px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors text-center"
              >
                Sign In as User
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin("admin@tathya.io", "ChangeMe!Admin123")}
                disabled={isLoading}
                className="rounded border border-border bg-card px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors text-center"
              >
                Sign In as Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
