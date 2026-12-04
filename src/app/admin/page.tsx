"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";

interface QuoteLeadRecord {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: string;
  internalNotes: string | null;
  fullName: string;
  phone: string;
  email: string;
  moveDate: string;
  preferredTime: string;
  fromAddress: string;
  fromPostcode: string;
  fromFloor: string;
  fromLift: string;
  toAddress: string;
  toPostcode: string;
  toFloor: string;
  toLift: string;
  moveType: string;
  vanSize: string;
  helpers: string;
  largeItems: string | null;
  approxBoxes: number | null;
  needsStorage: boolean;
  needsPacking: boolean;
  specialInstructions: string | null;
  estimatedMinGbp: number | null;
  estimatedMaxGbp: number | null;
  distanceMiles: number | null;
  pickupLongCarry: boolean;
  dropoffLongCarry: boolean;
  dismantleCount: number;
  hasSpecialtyItems: boolean;
  isCustomQuote: boolean;
  circuitBreakerReasons: string | null;
  peakMultiplier: number | null;
  peakReason: string | null;
  totalQuoteGbp: number | null;
  depositDueGbp: number | null;
  paymentStatus: string;
  stripeSessionId: string | null;
  gclid: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  landingPage: string | null;
}

interface CallbackLeadRecord {
  id: string;
  createdAt: string;
  status: string;
  name: string;
  phone: string;
  email: string | null;
  topic: string;
  message: string | null;
  gclid: string | null;
  utmCampaign: string | null;
}

interface AdminStats {
  totalQuotes: number;
  newQuotes: number;
  bookedQuotes: number;
  googleAdsLeads: number;
  totalCallbacks: number;
}

const STATUS_OPTIONS = ["NEW", "CONTACTED", "QUOTED", "BOOKED", "LOST"] as const;

export default function AdminLeadsPage() {
  const [authState, setAuthState] = useState<"checking" | "logged_out" | "logged_in">(
    "checking"
  );
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [quotes, setQuotes] = useState<QuoteLeadRecord[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackLeadRecord[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [storageMode, setStorageMode] = useState<"mysql" | "local-dev-json" | null>(
    null
  );
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"quotes" | "callbacks">("quotes");
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [resettingDb, setResettingDb] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (searchQuery.trim()) qs.set("q", searchQuery.trim());

      const res = await fetch(`/api/admin/leads?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthState("logged_out");
        setLoadingLeads(false);
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        quotes: QuoteLeadRecord[];
        callbacks: CallbackLeadRecord[];
        stats: AdminStats;
        storageMode?: "mysql" | "local-dev-json";
      };
      if (data.ok) {
        setQuotes(data.quotes);
        setCallbacks(data.callbacks);
        setStats(data.stats);
        setStorageMode(data.storageMode ?? null);
        setAuthState("logged_in");
      }
    } finally {
      setLoadingLeads(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const data = (await res.json()) as { authenticated?: boolean };
        if (!active) return;
        if (data.authenticated) {
          setAuthState("logged_in");
        } else {
          setAuthState("logged_out");
        }
      } catch {
        if (active) setAuthState("logged_out");
      }
    }
    void initAuth();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authState === "logged_in") {
      void fetchLeads();
    }
  }, [authState, fetchLeads]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setLoginError("Incorrect password. Please try again.");
        setLoggingIn(false);
        return;
      }
      setPassword("");
      setLoggingIn(false);
      setAuthState("logged_in");
    } catch {
      setLoginError("Login failed. Please try again.");
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthState("logged_out");
    setQuotes([]);
  }

  async function handleUpdateLead(
    id: string,
    updates: { status?: string; internalNotes?: string }
  ) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        await fetchLeads();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleDeleteLead(id: string, referenceCode: string) {
    if (!window.confirm(`Delete quote ${referenceCode}?`)) return;
    await fetch(`/api/admin/leads/${id}`, { method: "DELETE" });
    await fetchLeads();
  }

  async function handleResetDatabase() {
    const typed = window.prompt(
      "WARNING: This permanently removes ALL quotes, callbacks, and tracking events and rebuilds the MySQL tables cleanly.\n\nType RESET to confirm:"
    );
    if (typed !== "RESET") return;

    setResettingDb(true);
    try {
      const res = await fetch("/api/admin/database/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "RESET_ALL_DATA" }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        window.alert(data.error || "Database reset failed.");
      } else {
        await fetchLeads();
      }
    } finally {
      setResettingDb(false);
    }
  }

  if (authState === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
      </div>
    );
  }

  if (authState === "logged_out") {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-md p-8">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="light" size="lg" />
            <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-purple text-white">
              <Lock className="h-5 w-5 text-brand-orange" />
            </div>
            <h1 className="mt-3 font-heading text-2xl font-bold text-brand-purple">
              Staff Leads Inbox
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Sign in to view quote requests, Google Ads attribution, and export
              CSV reports.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Admin Password
              </label>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
              />
            </div>
            {loginError && (
              <p className="text-sm font-medium text-red-600">{loginError}</p>
            )}
            <Button type="submit" disabled={loggingIn} className="w-full">
              {loggingIn ? "Signing in…" : "Open Leads Inbox"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-brand-purple"
            >
              ← Back to Vectoremovals Website
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-brand-purple text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo variant="dark" />
            <div>
              <h1 className="font-heading text-lg font-bold">
                Leads & Google Ads Attribution Inbox
              </h1>
              <p className="text-xs text-slate-300">
                Manage UK move quotes, track campaign leads & export CSV
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={resettingDb}
              onClick={() => void handleResetDatabase()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-100 hover:bg-red-900/60 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{resettingDb ? "Rebuilding…" : "Reset & Rebuild DB"}</span>
            </button>
            <a
              href="/api/admin/leads/export"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-brand-orange-hover"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV for Marketer</span>
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Live Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        {storageMode === "local-dev-json" && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              Local Dev JSON Store active (<code>.local-dev-store.json</code>) —
              no local MySQL required. Production continues using MySQL.
            </span>
            <span className="rounded bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              LOCAL DEV STORE
            </span>
          </div>
        )}

        {/* Stats Row */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Total Quotes
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-brand-purple">
                {stats.totalQuotes}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                New / Uncontacted
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-brand-orange">
                {stats.newQuotes}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Booked Moves
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-emerald-600">
                {stats.bookedQuotes}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Google Ads (gclid)
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-blue-600">
                {stats.googleAdsLeads}
              </p>
            </Card>
            <Card className="p-4 col-span-2 lg:col-span-1">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Contact / Callbacks
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-slate-800">
                {stats.totalCallbacks}
              </p>
            </Card>
          </div>
        )}

        {/* Controls */}
        <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("quotes")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === "quotes"
                  ? "bg-brand-purple text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Quote Requests ({quotes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("callbacks")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                activeTab === "callbacks"
                  ? "bg-brand-purple text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Callbacks & Messages ({callbacks.length})
            </button>
          </div>

          {activeTab === "quotes" && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, ref, postcode…"
                  className="pl-9 w-56"
                />
              </div>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-40"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void fetchLeads()}
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingLeads ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </Button>
            </div>
          )}
        </Card>

        {/* Quotes Tab */}
        {activeTab === "quotes" && (
          <div className="space-y-4">
            {quotes.length === 0 ? (
              <Card className="p-12 text-center text-sm text-slate-500">
                No quote leads found yet. Submit a test quote on{" "}
                <Link href="/quote" className="font-semibold text-brand-orange underline">
                  /quote
                </Link>{" "}
                to see it appear here.
              </Card>
            ) : (
              quotes.map((lead) => (
                <Card key={lead.id} className="p-5 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="purple">{lead.referenceCode}</Badge>
                        <Badge
                          variant={
                            lead.status === "BOOKED"
                              ? "green"
                              : lead.status === "NEW"
                              ? "orange"
                              : "slate"
                          }
                        >
                          {lead.status}
                        </Badge>
                        {lead.paymentStatus && (
                          <Badge
                            variant={
                              lead.paymentStatus === "PAID" ||
                              lead.paymentStatus === "SIMULATED_PAID"
                                ? "green"
                                : lead.paymentStatus === "CUSTOM_PENDING"
                                ? "orange"
                                : "slate"
                            }
                          >
                            {lead.paymentStatus === "PAID"
                              ? "25% Deposit Paid"
                              : lead.paymentStatus === "SIMULATED_PAID"
                              ? "Test Deposit Paid"
                              : lead.paymentStatus === "CUSTOM_PENDING"
                              ? "Custom Quote"
                              : "Unpaid"}
                          </Badge>
                        )}
                        {lead.gclid && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-200">
                            Google Ads (gclid)
                          </span>
                        )}
                        {lead.utmCampaign && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            Campaign: {lead.utmCampaign}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          {new Date(lead.createdAt).toLocaleString("en-GB")}
                        </span>
                      </div>

                      <h2 className="font-heading text-xl font-bold text-slate-900">
                        {lead.fullName} —{" "}
                        <span className="text-brand-purple">
                          {lead.fromPostcode} → {lead.toPostcode}
                        </span>
                      </h2>

                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <Phone className="h-3.5 w-3.5 text-brand-orange" />
                          <span>{lead.phone}</span>
                        </a>
                        <a
                          href={getWhatsAppUrl(
                            `Hi ${lead.fullName}, following up on your Vectoremovals quote ${lead.referenceCode}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-whatsapp px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <span className="text-slate-600">{lead.email}</span>
                      </div>

                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-slate-600">
                        <div>
                          <strong>Date:</strong> {lead.moveDate} (
                          {lead.preferredTime})
                        </div>
                        <div>
                          <strong>Move:</strong> {lead.moveType} • {lead.vanSize}
                        </div>
                        <div>
                          <strong>Crew:</strong> {lead.helpers}
                        </div>
                        <div>
                          <strong>
                            {lead.totalQuoteGbp !== null && lead.totalQuoteGbp !== undefined
                              ? "Fixed Quote:"
                              : "Guide Estimate:"}
                          </strong>{" "}
                          {lead.totalQuoteGbp !== null && lead.totalQuoteGbp !== undefined
                            ? `£${lead.totalQuoteGbp.toFixed(2)}${
                                lead.depositDueGbp !== null &&
                                lead.depositDueGbp !== undefined
                                  ? ` (25%: £${lead.depositDueGbp.toFixed(2)})`
                                  : ""
                              }`
                            : lead.estimatedMinGbp
                            ? `£${lead.estimatedMinGbp} – £${lead.estimatedMaxGbp}`
                            : "Custom"}
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1 pt-1">
                        <p>
                          <strong>From:</strong> {lead.fromAddress} (Floor:{" "}
                          {lead.fromFloor}, Lift: {lead.fromLift}) |{" "}
                          <strong>To:</strong> {lead.toAddress} (Floor:{" "}
                          {lead.toFloor}, Lift: {lead.toLift})
                        </p>
                        {(lead.distanceMiles !== null && lead.distanceMiles !== undefined) ||
                        lead.peakReason ||
                        lead.circuitBreakerReasons ? (
                          <p>
                            {lead.distanceMiles !== null &&
                              lead.distanceMiles !== undefined && (
                                <span>
                                  <strong>Distance:</strong> {lead.distanceMiles} mi •{" "}
                                </span>
                              )}
                            {lead.peakReason && (
                              <span>
                                <strong>Rate Rule:</strong> {lead.peakReason} •{" "}
                              </span>
                            )}
                            {lead.circuitBreakerReasons && (
                              <span className="text-amber-700">
                                <strong>Custom Triggers:</strong>{" "}
                                {lead.circuitBreakerReasons}
                              </span>
                            )}
                          </p>
                        ) : null}
                        {(lead.largeItems ||
                          lead.approxBoxes ||
                          lead.needsPacking ||
                          lead.needsStorage ||
                          lead.specialInstructions) && (
                          <p>
                            {lead.largeItems && (
                              <span>
                                <strong>Items:</strong> {lead.largeItems} •{" "}
                              </span>
                            )}
                            {lead.approxBoxes ? (
                              <span>
                                <strong>Boxes:</strong> ~{lead.approxBoxes} •{" "}
                              </span>
                            ) : null}
                            {lead.needsPacking && <span>Packing Requested • </span>}
                            {lead.needsStorage && <span>Storage Requested • </span>}
                            {lead.specialInstructions && (
                              <span>
                                <strong>Notes:</strong> {lead.specialInstructions}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Status & Notes Actions */}
                    <div className="w-full lg:w-64 shrink-0 space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                          Update Status
                        </label>
                        <Select
                          value={lead.status}
                          disabled={savingId === lead.id}
                          onChange={(e) =>
                            void handleUpdateLead(lead.id, {
                              status: e.target.value,
                            })
                          }
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                          Internal Note
                        </label>
                        <div className="flex gap-1.5">
                          <Input
                            value={
                              notesDraft[lead.id] ?? lead.internalNotes ?? ""
                            }
                            onChange={(e) =>
                              setNotesDraft((prev) => ({
                                ...prev,
                                [lead.id]: e.target.value,
                              }))
                            }
                            placeholder="Quoted £…"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={savingId === lead.id}
                            onClick={() =>
                              void handleUpdateLead(lead.id, {
                                internalNotes:
                                  notesDraft[lead.id] ??
                                  lead.internalNotes ??
                                  "",
                              })
                            }
                          >
                            Save
                          </Button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void handleDeleteLead(lead.id, lead.referenceCode)
                        }
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Lead</span>
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Callbacks Tab */}
        {activeTab === "callbacks" && (
          <div className="space-y-4">
            {callbacks.length === 0 ? (
              <Card className="p-12 text-center text-sm text-slate-500">
                No callback or contact messages yet.
              </Card>
            ) : (
              callbacks.map((cb) => (
                <Card key={cb.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="orange">{cb.topic}</Badge>
                      {cb.gclid && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          Google Ads
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(cb.createdAt).toLocaleString("en-GB")}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-lg font-bold text-slate-900">
                    {cb.name} — {cb.phone}
                  </h3>
                  {cb.email && (
                    <p className="text-xs text-slate-500">{cb.email}</p>
                  )}
                  {cb.message && (
                    <p className="mt-2 text-sm text-slate-700">{cb.message}</p>
                  )}
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
