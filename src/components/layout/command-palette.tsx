"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Search,
  ShieldCheck,
  History,
  ShieldAlert,
  Info,
  Mail,
  Lock,
  FileText,
  Moon,
  Sun,
  LogIn,
  ArrowRight,
  Command as CommandIcon,
} from "lucide-react";

interface CommandItem {
  id: string;
  title: string;
  description: string;
  category: "Navigation" | "Actions" | "Legal";
  icon: React.ReactNode;
  perform: () => void;
  keywords?: string[];
}

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const closePalette = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setSelectedIndex(0);
  }, []);

  const commands: CommandItem[] = [
    {
      id: "nav-verify",
      title: "Verify News Claim",
      description: "Analyze a news URL or claim description against trusted fact-checkers",
      category: "Navigation",
      icon: <ShieldCheck className="h-4 w-4 text-primary" />,
      perform: () => {
        router.push("/");
        closePalette();
      },
      keywords: ["home", "check", "news", "fact", "verify"],
    },
    {
      id: "nav-history",
      title: "Verification History",
      description: "View past analysis results, audit scores, and recheck evidence",
      category: "Navigation",
      icon: <History className="h-4 w-4 text-primary" />,
      perform: () => {
        router.push("/history");
        closePalette();
      },
      keywords: ["history", "past", "saved", "archive", "checks"],
    },
    {
      id: "nav-admin",
      title: "Admin Portal",
      description: "Manage source trust tiers, allow-lists, and user verdict disputes",
      category: "Navigation",
      icon: <ShieldAlert className="h-4 w-4 text-purple-600" />,
      perform: () => {
        router.push("/admin");
        closePalette();
      },
      keywords: ["admin", "portal", "tiers", "sources", "dashboard"],
    },
    {
      id: "nav-about",
      title: "About Methodology",
      description: "Learn how the 4-tier credibility algorithm and IFCN data work",
      category: "Navigation",
      icon: <Info className="h-4 w-4 text-blue-600" />,
      perform: () => {
        router.push("/about");
        closePalette();
      },
      keywords: ["about", "methodology", "algorithm", "sources", "standards"],
    },
    {
      id: "nav-contact",
      title: "Contact & Dispute Verdict",
      description: "Report an incorrect score, request feature, or contact developers",
      category: "Navigation",
      icon: <Mail className="h-4 w-4 text-emerald-600" />,
      perform: () => {
        router.push("/contact");
        closePalette();
      },
      keywords: ["contact", "dispute", "ticket", "feedback", "support"],
    },
    {
      id: "act-theme",
      title: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`,
      description: "Toggle website color scheme",
      category: "Actions",
      icon: theme === "dark" ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-indigo-500" />,
      perform: () => {
        setTheme(theme === "dark" ? "light" : "dark");
        closePalette();
      },
      keywords: ["theme", "dark", "light", "mode", "color"],
    },
    {
      id: "act-auth",
      title: "Sign In / Account Management",
      description: "Access registered features, saved audits, and researcher sessions",
      category: "Actions",
      icon: <LogIn className="h-4 w-4 text-blue-500" />,
      perform: () => {
        router.push("/auth");
        closePalette();
      },
      keywords: ["login", "signin", "auth", "account", "register"],
    },
    {
      id: "legal-privacy",
      title: "Privacy Policy",
      description: "Data handling, retention periods, and user privacy protections",
      category: "Legal",
      icon: <Lock className="h-4 w-4 text-muted-foreground" />,
      perform: () => {
        router.push("/privacy");
        closePalette();
      },
      keywords: ["privacy", "gdpr", "data", "cookies", "security"],
    },
    {
      id: "legal-terms",
      title: "Terms of Service",
      description: "Acceptable use guidelines, liability limitations, and disclaimers",
      category: "Legal",
      icon: <FileText className="h-4 w-4 text-muted-foreground" />,
      perform: () => {
        router.push("/terms");
        closePalette();
      },
      keywords: ["terms", "conditions", "legal", "disclaimer", "license"],
    },
  ];

  const filteredCommands = commands.filter((cmd) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    const matchTitle = cmd.title.toLowerCase().includes(q);
    const matchDesc = cmd.description.toLowerCase().includes(q);
    const matchKeywords = cmd.keywords?.some((k) => k.toLowerCase().includes(q));
    return matchTitle || matchDesc || matchKeywords;
  });

  // Global hotkey Ctrl+K / Cmd+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closePalette();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closePalette]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
  }, [isOpen]);

  // Keyboard navigation within list
  function handleInputKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filteredCommands.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % (filteredCommands.length || 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].perform();
      }
    }
  }

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 md:pt-24 bg-background/80 backdrop-blur-xs transition-opacity animate-in fade-in"
      onClick={closePalette}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/20">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command or search destination..."
            className="w-full bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-hidden"
            aria-autocomplete="list"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          role="listbox"
          className="max-h-80 overflow-y-auto p-2 divide-y divide-border/40"
        >
          {filteredCommands.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching commands or destinations found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => (
              <button
                key={cmd.id}
                role="option"
                aria-selected={idx === selectedIndex}
                onClick={() => cmd.perform()}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                  idx === selectedIndex
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-muted"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`rounded-md p-1.5 shrink-0 ${
                      idx === selectedIndex
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {cmd.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{cmd.title}</p>
                    <p
                      className={`text-[11px] truncate ${
                        idx === selectedIndex
                          ? "text-primary-foreground/80"
                          : "text-muted-foreground"
                      }`}
                    >
                      {cmd.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    idx === selectedIndex
                      ? "text-primary-foreground opacity-100"
                      : "text-muted-foreground opacity-40"
                  }`}
                />
              </button>
            ))
          )}
        </div>

        {/* Bottom Helper Bar */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/40 text-[11px] text-muted-foreground font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
            <span>ESC to close</span>
          </div>
          <div className="flex items-center gap-1">
            <CommandIcon className="h-3 w-3" />
            <span>Tathya Quick Nav</span>
          </div>
        </div>
      </div>
    </div>
  );
}
