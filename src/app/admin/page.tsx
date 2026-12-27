"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Database,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Plus,
  RotateCw,
  Mail,
  Filter,
  Layers,
  ExternalLink,
  Search,
} from "lucide-react";
import type { StoredContactReport, StoredSourceDomain } from "@/lib/store/repository";
import { useDebounce } from "@/lib/utils/timing";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<"sources" | "reports">("sources");
  const [sources, setSources] = useState<StoredSourceDomain[]>([]);
  const [reports, setReports] = useState<StoredContactReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceSearch, setSourceSearch] = useState("");
  const debouncedSourceSearch = useDebounce(sourceSearch, 200);

  // New domain form state
  const [domain, setDomain] = useState("");
  const [trustTier, setTrustTier] = useState<"T1" | "T2" | "T3" | "T4">("T2");
  const [isSatire, setIsSatire] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [notes, setNotes] = useState("");
  const [sourceFormSuccess, setSourceFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setIsLoading(true);
    setError(null);
    try {
      const [resSources, resReports] = await Promise.all([
        fetch("/api/admin/sources"),
        fetch("/api/admin/reports"),
      ]);

      if (resSources.ok) {
        const json = await resSources.json();
        setSources(json.data || []);
      } else {
        throw new Error(`Failed to load sources (HTTP ${resSources.status})`);
      }

      if (resReports.ok) {
        const json = await resReports.json();
        setReports(json.data || []);
      } else {
        throw new Error(`Failed to load reports (HTTP ${resReports.status})`);
      }
    } catch (err) {
      setError((err as Error).message || "Admin data synchronization failed.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!domain.trim()) return;
    setError(null);

    try {
      const res = await fetch("/api/admin/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: domain.trim(),
          trustTier,
          isSatire,
          isBlocked,
          notes: notes.trim() || undefined,
        }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to save domain allow-list.");
      }

      setSourceFormSuccess(`Domain ${domain} saved successfully.`);
      setDomain("");
      setNotes("");
      setIsSatire(false);
      setIsBlocked(false);
      setTimeout(() => setSourceFormSuccess(null), 3500);
      await fetchData();
    } catch (err) {
      setError((err as Error).message || "Error saving source domain.");
    }
  }

  async function handleUpdateReportStatus(id: string, status: "open" | "in_review" | "resolved" | "dismissed") {
    setError(null);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        throw new Error("Failed to update ticket status");
      }
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      setError((err as Error).message || "Ticket status update failed.");
    }
  }

  const filteredSources = sources.filter((s) => {
    const q = debouncedSourceSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      s.domain.toLowerCase().includes(q) ||
      (s.notes || "").toLowerCase().includes(q) ||
      s.trustTier.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-16 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded bg-primary/10 px-2.5 py-1 text-xs font-mono font-medium text-primary mb-2">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Administrator Console</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Platform Governance &amp; Allow-List</h1>
          <p className="text-xs text-muted-foreground">
            Configure trust weighting tiers, manage blacklisted/satirical outlets, and audit contested verification claims.
          </p>
        </div>

        {/* Tab switch & Refresh */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData()}
            disabled={isLoading}
            className="flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <div className="flex rounded border border-border p-1 bg-muted/30 text-xs">
            <button
              onClick={() => setActiveTab("sources")}
              className={`rounded px-3 py-1.5 font-semibold transition-colors ${
                activeTab === "sources" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Source Domains ({sources.length})
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className={`rounded px-3 py-1.5 font-semibold transition-colors ${
                activeTab === "reports" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Dispute Reports ({reports.length})
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchData()}
            className="rounded border border-destructive/40 bg-background px-2.5 py-0.5 font-semibold hover:bg-muted transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="p-16 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
          <RotateCw className="h-4 w-4 animate-spin" />
          <span>Loading governance records...</span>
        </div>
      ) : activeTab === "sources" ? (
        <div className="space-y-8">
          {/* Add / Edit Source Domain */}
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h2 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              <span>Register or Update Source Domain Trust Tier</span>
            </h2>

            {sourceFormSuccess && (
              <div className="mb-4 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{sourceFormSuccess}</span>
              </div>
            )}

            <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Domain</label>
                <input
                  type="text"
                  required
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="e.g. reuters.com"
                  className="w-full rounded border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Trust Tier</label>
                <select
                  value={trustTier}
                  onChange={(e) => setTrustTier(e.target.value as any)}
                  className="w-full rounded border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="T1">T1 — Highest Trust (IFCN, Official)</option>
                  <option value="T2">T2 — High Trust (Major Wires)</option>
                  <option value="T3">T3 — Moderate Trust (Regional)</option>
                  <option value="T4">T4 — Low Trust / Satire</option>
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-semibold text-foreground">Editorial Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. National wire service with published correction policies"
                  className="w-full rounded border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border/50">
                <div className="flex items-center gap-6 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSatire}
                      onChange={(e) => setIsSatire(e.target.checked)}
                      className="rounded border-input text-primary"
                    />
                    <span>Flag as Satirical / Parody Outlet</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBlocked}
                      onChange={(e) => setIsBlocked(e.target.checked)}
                      className="rounded border-input text-destructive"
                    />
                    <span className="text-destructive font-medium">Block / Disallow Domain</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Save to Allow-List
                </button>
              </div>
            </form>
          </div>

          {/* Source Domains Search Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Filter domains (debounced)..."
                className="w-full rounded border border-input bg-background pl-9 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">
              Showing {filteredSources.length} of {sources.length} domains
            </span>
          </div>

          {/* Source Domains Table */}
          <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 font-mono text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Domain</th>
                  <th className="px-4 py-3">Trust Tier</th>
                  <th className="px-4 py-3">Classification Flags</th>
                  <th className="px-4 py-3">Editorial Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {filteredSources.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground text-xs font-sans">
                      No matching source domains found.
                    </td>
                  </tr>
                ) : (
                  filteredSources.map((s) => (
                  <tr key={s.domain} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-semibold text-foreground">{s.domain}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-bold">
                        {s.trustTier}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px]">
                      {s.isSatire && (
                        <span className="mr-1.5 rounded bg-purple-500/10 px-1.5 py-0.5 text-purple-700 dark:text-purple-300">
                          Satire
                        </span>
                      )}
                      {s.isBlocked && (
                        <span className="rounded bg-red-500/10 px-1.5 py-0.5 text-red-700 dark:text-red-300">
                          Blocked
                        </span>
                      )}
                      {!s.isSatire && !s.isBlocked && (
                        <span className="text-muted-foreground">Standard</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-sans text-muted-foreground text-[11px]">
                      {s.notes || "—"}
                    </td>
                  </tr>
                ))) }
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Incorrect Verdict / Contact Reports Queue (FR-14, EC-23) */
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Auditing disputed checks submitted by readers. Grouped by Check ID to detect recurring scoring anomalies.
          </div>

          {reports.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-16 text-center text-xs text-muted-foreground">
              No outstanding dispute reports in the queue.
            </div>
          ) : (
            reports.map((report) => (
              <div
                key={report.id}
                className="rounded-lg border border-border bg-card p-4 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-foreground">{report.name}</span>
                    <span className="text-[11px] font-mono text-muted-foreground">&lt;{report.email}&gt;</span>
                    <span className="rounded bg-secondary px-2 py-0.2 text-[10px] font-mono uppercase">
                      {report.category}
                    </span>
                    {report.spamFlagged && (
                      <span className="rounded bg-destructive/10 text-destructive px-1.5 py-0.2 text-[9px] font-mono font-bold">
                        Spam Flagged
                      </span>
                    )}
                  </div>

                  {/* Status Dropdown */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground text-[11px]">Status:</span>
                    <select
                      value={report.status}
                      onChange={(e) => handleUpdateReportStatus(report.id, e.target.value as any)}
                      className="rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="open">Open</option>
                      <option value="in_review">In Review</option>
                      <option value="resolved">Resolved</option>
                      <option value="dismissed">Dismissed</option>
                    </select>
                  </div>
                </div>

                {report.checkId && (
                  <div className="flex items-center gap-2 text-xs font-mono bg-muted/30 p-2 rounded border border-border/60">
                    <span className="text-muted-foreground">Attached Check ID:</span>
                    <span className="font-bold text-primary">{report.checkId}</span>
                    {report.reasonCode && (
                      <span className="rounded bg-amber-500/10 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 text-[10px]">
                        {report.reasonCode}
                      </span>
                    )}
                  </div>
                )}

                <p className="text-xs text-foreground leading-relaxed bg-background/50 p-2.5 rounded border border-border/40">
                  {report.message}
                </p>

                <div className="text-[10px] font-mono text-muted-foreground text-right">
                  Logged on {new Date(report.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
