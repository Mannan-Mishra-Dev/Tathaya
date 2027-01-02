"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  History,
  Search,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  Trash2,
  Calendar,
  Layers,
  CheckSquare,
  Square,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import type { StoredCheck } from "@/lib/store/repository";
import { useDebounce } from "@/lib/utils/timing";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmModal } from "@/components/ui/confirm-modal";

export default function HistoryPage() {
  const [checks, setChecks] = useState<StoredCheck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 250);
  const [selectedVerdictFilter, setSelectedVerdictFilter] = useState<string>("ALL");
  const [selectedCheck, setSelectedCheck] = useState<StoredCheck | null>(null);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Confirm Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  }>({
    title: "",
    description: "",
    action: async () => {},
  });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checks");
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || `Failed to fetch history (HTTP ${res.status})`);
      }
      const json = await res.json();
      setChecks(json.data || []);
      if (json.data && json.data.length > 0) {
        setSelectedCheck((current) => current ?? json.data[0]);
      }
    } catch (err) {
      setError((err as Error).message || "Unable to reach the verification vault.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Filter checks based on debounced search and verdict category
  const filteredChecks = checks.filter((c) => {
    const query = debouncedSearch.toLowerCase().trim();
    const matchesSearch =
      !query ||
      (c.normalizedClaim || c.rawInput).toLowerCase().includes(query) ||
      (c.explanation || "").toLowerCase().includes(query);

    if (!matchesSearch) return false;

    if (selectedVerdictFilter === "ALL") return true;
    if (selectedVerdictFilter === "GENUINE") return (c.score || 0) >= 55;
    if (selectedVerdictFilter === "FABRICATED") return c.score !== null && (c.score || 0) <= 44;
    if (selectedVerdictFilter === "UNVERIFIED") return c.score !== null && c.score >= 45 && c.score <= 54;
    if (selectedVerdictFilter === "SATIRE") return c.band?.toLowerCase().includes("satire");

    return true;
  });

  // Toggle selection for an individual item
  function toggleSelectItem(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  // Select all or deselect all
  function toggleSelectAll() {
    if (selectedIds.size === filteredChecks.length && filteredChecks.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredChecks.map((c) => c.id)));
    }
  }

  // Optimistic Single Delete with Rollback
  function promptSingleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setModalConfig({
      title: "Delete Verification Record",
      description: "Are you sure you want to delete this saved fact check? Its evidence trail and score history will be removed permanently.",
      action: async () => {
        setIsDeleting(true);
        const previousChecks = [...checks];
        // Optimistic UI update
        setChecks((prev) => prev.filter((c) => c.id !== id));
        if (selectedCheck?.id === id) {
          setSelectedCheck(null);
        }
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });

        try {
          const res = await fetch(`/api/checks/${id}`, { method: "DELETE" });
          if (!res.ok) {
            throw new Error("Server rejected deletion");
          }
        } catch {
          // Rollback on failure
          setChecks(previousChecks);
          alert("Failed to delete record from server. Operation rolled back.");
        } finally {
          setIsDeleting(false);
          setModalOpen(false);
        }
      },
    });
    setModalOpen(true);
  }

  // Optimistic Bulk Delete with Rollback
  function promptBulkDelete() {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    const idsToDelete = Array.from(selectedIds);

    setModalConfig({
      title: `Delete ${count} Verification Record${count > 1 ? "s" : ""}`,
      description: `Are you sure you want to delete ${count} selected records? This bulk operation cannot be undone.`,
      action: async () => {
        setIsDeleting(true);
        const previousChecks = [...checks];
        // Optimistic UI update
        setChecks((prev) => prev.filter((c) => !selectedIds.has(c.id)));
        if (selectedCheck && selectedIds.has(selectedCheck.id)) {
          setSelectedCheck(null);
        }
        setSelectedIds(new Set());

        try {
          const res = await fetch("/api/checks", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: idsToDelete }),
          });
          if (!res.ok) {
            throw new Error("Bulk deletion failed");
          }
        } catch {
          // Rollback on failure
          setChecks(previousChecks);
          alert("Bulk delete operation failed. Restoring items.");
        } finally {
          setIsDeleting(false);
          setModalOpen(false);
        }
      },
    });
    setModalOpen(true);
  }

  function getBandBadge(score: number | null, band: string | null) {
    if (score === null || band?.toLowerCase().includes("satire")) {
      return {
        class: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30",
        label: "Satire",
        icon: <Sparkles className="h-3 w-3" />,
      };
    }
    if (score >= 80) {
      return {
        class: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        label: `${score}% Genuine`,
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    if (score >= 55) {
      return {
        class: "bg-lime-500/10 text-lime-800 dark:text-lime-300 border-lime-500/30",
        label: `${score}% Leans Genuine`,
        icon: <CheckCircle2 className="h-3 w-3" />,
      };
    }
    if (score >= 45) {
      return {
        class: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30",
        label: `${score}% Unverified`,
        icon: <HelpCircle className="h-3 w-3" />,
      };
    }
    return {
      class: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30",
      label: `${score}% Fabricated`,
      icon: <XCircle className="h-3 w-3" />,
    };
  }

  return (
    <div data-tathya-page="history" className="mx-auto max-w-6xl px-4 py-8 md:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-xs font-mono font-medium text-primary mb-2">
            <History className="h-3.5 w-3.5" />
            <span>Audit Trail &amp; Verification Vault</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Verification History
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Review past news verifications, inspect evidence trails, or manage saved audits.
          </p>
        </div>

        <Link
          href="/verify"
          className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors shrink-0"
        >
          Run New Verification
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchHistory()}
            className="rounded border border-destructive/40 bg-background px-3 py-1 font-semibold hover:bg-muted transition-colors shrink-0"
          >
            Retry Fetch
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            aria-label="Search verification history"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search claims (debounced live filter)..."
            className="w-full rounded border border-input bg-background pl-9 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* Verdict filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs pb-1">
          {[
            { id: "ALL", label: "All Verdicts" },
            { id: "GENUINE", label: "Genuine" },
            { id: "FABRICATED", label: "Fabricated" },
            { id: "UNVERIFIED", label: "Unverified" },
            { id: "SATIRE", label: "Satire" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedVerdictFilter(tab.id)}
              className={`rounded px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap ${
                selectedVerdictFilter === tab.id
                  ? "bg-secondary text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Controls Bar */}
      {filteredChecks.length > 0 && (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-border/80 bg-muted/30 text-xs">
          <button
            onClick={toggleSelectAll}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground font-medium transition-colors"
          >
            {selectedIds.size === filteredChecks.length && filteredChecks.length > 0 ? (
              <CheckSquare className="h-4 w-4 text-primary" />
            ) : (
              <Square className="h-4 w-4" />
            )}
            <span>
              {selectedIds.size === filteredChecks.length
                ? "Deselect All"
                : `Select All (${filteredChecks.length})`}
            </span>
          </button>

          {selectedIds.size > 0 && (
            <div className="flex items-center gap-3 animate-in fade-in">
              <span className="font-mono text-muted-foreground text-[11px]">
                {selectedIds.size} selected
              </span>
              <button
                onClick={promptBulkDelete}
                className="flex items-center gap-1.5 rounded bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground px-3 py-1 font-semibold transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Selected ({selectedIds.size})</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content: Split List and Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: List of Checks */}
        <div className="lg:col-span-5 space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-lg border border-border/70 p-4 bg-card space-y-3">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-4 w-4 rounded" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <div className="flex justify-between pt-2 border-t border-border/40">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? null : filteredChecks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-4 bg-card/50">
              <div className="mx-auto max-w-[180px]">
                <Image
                  src="/illustrations/empty-history.svg"
                  alt="Empty history vault"
                  width={180}
                  height={135}
                  className="mx-auto"
                />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">No verification records found</p>
                <p className="text-xs text-muted-foreground">
                  {searchQuery
                    ? "Try adjusting your search keywords or clearing active filters."
                    : "You haven't run any fact checks yet. Your audit history will appear here."}
                </p>
              </div>
              <Link
                href="/verify"
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verify Your First Claim</span>
              </Link>
            </div>
          ) : (
            filteredChecks.map((check) => {
              const badge = getBandBadge(check.score, check.band);
              const isSelected = selectedCheck?.id === check.id;
              const isChecked = selectedIds.has(check.id);

              return (
                <div
                  key={check.id}
                  onClick={() => setSelectedCheck(check)}
                  className={`rounded-lg border p-4 cursor-pointer transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => toggleSelectItem(check.id, e)}
                        className="text-muted-foreground hover:text-foreground p-0.5"
                        title={isChecked ? "Deselect" : "Select for bulk action"}
                        aria-label="Toggle selection"
                      >
                        {isChecked ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                      <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-mono font-medium ${badge.class}`}>
                        {badge.icon}
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    <button
                      onClick={(e) => promptSingleDelete(check.id, e)}
                      className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                      title="Delete record"
                      aria-label="Delete record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="font-semibold text-xs text-foreground line-clamp-2 leading-relaxed">
                    {check.normalizedClaim || check.rawInput}
                  </h3>

                  <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-muted-foreground border-t border-border/40 pt-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(check.createdAt).toLocaleDateString()}
                    </span>
                    <span>{check.evidenceItems?.length || 0} sources</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Check Detail View */}
        <div className="lg:col-span-7">
          {selectedCheck ? (
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-6 sticky top-20">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="text-xs font-mono text-muted-foreground">
                  Check ID: <span className="font-bold text-foreground">{selectedCheck.id}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/contact?category=incorrect_verdict&checkId=${selectedCheck.id}`}
                    className="text-xs text-muted-foreground hover:text-destructive underline"
                  >
                    Dispute Result
                  </Link>
                </div>
              </div>

              {/* Main Headline & Score Badge */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {(() => {
                    const b = getBandBadge(selectedCheck.score, selectedCheck.band);
                    return (
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${b.class}`}>
                        {b.icon}
                        <span>{selectedCheck.band || b.label}</span>
                      </span>
                    );
                  })()}
                  <span className="text-xs font-mono text-muted-foreground">
                    Scoring Engine v{selectedCheck.scoringVersion || "1.0.0"}
                  </span>
                </div>

                <h2 className="text-base font-bold text-foreground leading-snug">
                  {selectedCheck.normalizedClaim || selectedCheck.rawInput}
                </h2>
                {selectedCheck.explanation && (
                  <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 p-3 rounded-lg border border-border/60">
                    {selectedCheck.explanation}
                  </p>
                )}
              </div>

              {/* Evidence Items Breakdown */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Sourced Evidence Catalog ({selectedCheck.evidenceItems?.length || 0})</span>
                </h4>

                {(!selectedCheck.evidenceItems || selectedCheck.evidenceItems.length === 0) ? (
                  <p className="text-xs text-muted-foreground italic">No evidence items attached to this audit.</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {selectedCheck.evidenceItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-border/70 bg-background p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground flex items-center gap-1.5">
                            <span>{item.sourceName}</span>
                            <span className="text-[10px] font-mono text-primary font-bold">({item.trustTier})</span>
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-mono uppercase font-bold ${
                              item.stance === "supporting"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : item.stance === "contradicting"
                                ? "bg-red-500/10 text-red-700 dark:text-red-300"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.stance}
                          </span>
                        </div>
                        <p className="text-muted-foreground leading-relaxed text-[11px]">{item.summary}</p>
                        {item.url && (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline font-medium"
                          >
                            <span>Inspect Source URL</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-xs text-muted-foreground">
              Select a verification check on the left to inspect its evidence trail.
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={modalOpen}
        title={modalConfig.title}
        description={modalConfig.description}
        confirmLabel="Yes, Delete Record"
        isDestructive={true}
        isLoading={isDeleting}
        onConfirm={modalConfig.action}
        onCancel={() => setModalOpen(false)}
      />
    </div>
  );
}
