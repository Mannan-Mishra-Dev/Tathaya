"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldCheck, LogOut, User, Menu, X, Search } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentRole, setCurrentRole] = useState<string>("anonymous");
  const [currentUser, setCurrentUser] = useState<{ email?: string; displayName?: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchSession();
    setMobileMenuOpen(false);
  }, [pathname]);

  async function fetchSession() {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setCurrentRole(data.role || "anonymous");
        setCurrentUser(data.user);
      }
    } catch {
      // Fallback
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentRole("anonymous");
      setCurrentUser(null);
      setMobileMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      // Fallback
    }
  }

  const nav = [
    { href: "/verify", label: "Verify Claim" },
    { href: "/history", label: "History", roleRequired: "registered" },
    { href: "/about", label: "About & Methodology" },
    { href: "/contact", label: "Contact Us" },
    { href: "/admin", label: "Admin Console", roleRequired: "admin" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <div className="flex items-center leading-none">
              <span className="text-lg font-bold tracking-tight">Tathya</span>
            </div>
            <p className="text-[10px] text-muted-foreground font-mono">Fact &amp; Credibility Engine</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
          {nav.map((item) => {
            const isActive = pathname === item.href;
            if (item.roleRequired === "registered" && currentRole === "anonymous") return null;
            if (item.roleRequired === "admin" && currentRole !== "admin") return null;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-secondary text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Desktop auth indicator / CTAs + Theme Toggle + Mobile Menu Button */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded border border-border/80 bg-muted/40 px-2.5 py-1 text-xs">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium text-foreground max-w-[130px] truncate">
                  {currentUser.displayName || currentUser.email}
                </span>
                {currentRole === "admin" && (
                  <span className="rounded bg-primary/10 px-1.5 py-0.2 font-mono text-[9px] font-semibold text-primary uppercase">
                    Admin
                  </span>
                )}
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="font-medium">Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="hidden sm:inline-flex rounded bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
            >
              Sign In
            </Link>
          )}

          <button
            onClick={() => {
              window.dispatchEvent(
                new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }),
              );
            }}
            className="hidden sm:inline-flex items-center gap-1.5 rounded border border-border bg-muted/40 px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Open Command Palette (Ctrl+K)"
            aria-label="Open Command Palette (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5" />
            <kbd className="font-mono text-[10px] bg-background border border-border px-1 py-0.2 rounded">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded border border-border/80 bg-muted/40 text-foreground hover:bg-muted transition-colors"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border/60 bg-background/95 px-4 pt-3 pb-6 space-y-4 shadow-lg backdrop-blur-lg animate-in slide-in-from-top duration-200">
          {/* User Status Bar on Mobile */}
          {currentUser ? (
            <div className="flex items-center justify-between rounded border border-border/80 bg-muted/40 p-2.5 text-xs">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <div>
                  <div className="font-semibold text-foreground">
                    {currentUser.displayName || currentUser.email}
                  </div>
                  <div className="text-[10px] text-muted-foreground capitalize font-mono">
                    Role: {currentRole}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1 pb-2">
              <span className="text-xs text-muted-foreground font-mono">Guest Mode (5 checks/day)</span>
              <Link
                href="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors"
              >
                Sign In / Register
              </Link>
            </div>
          )}

          {/* Links List */}
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {nav.map((item) => {
              const isActive = pathname === item.href;
              if (item.roleRequired === "registered" && currentRole === "anonymous") return null;
              if (item.roleRequired === "admin" && currentRole !== "admin") return null;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-secondary text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-border/40 mt-2 flex flex-col space-y-1">
              <Link
                href="/privacy"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Terms of Service
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
