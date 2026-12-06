"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ExternalLink,
  List,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Settings,
  X,
} from "lucide-react";
import { BRAND, getCustomerWhatsAppUrl } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { PipelineView } from "@/components/admin/PipelineView";
import { DispatchSchedule } from "@/components/admin/DispatchSchedule";
import { LeadDetailDialog } from "@/components/admin/LeadDetailDialog";
import { ManualLeadDialog } from "@/components/admin/ManualLeadDialog";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import {
  CampaignsStudio,
  TemplatesStudio,
} from "@/components/admin/MarketingStudio";
import { AnalyticsAndPromos } from "@/components/admin/AnalyticsAndPromos";
import {
  DEFAULT_MOVE_CHECKLIST_LABELS,
  type AdminStats,
  type CallbackLeadRecord,
  type EmailLogRecord,
  type EmailTemplateRecord,
  type QuoteLeadRecord,
} from "@/components/admin/types";

type AdminSection =
  | "pipeline"
  | "schedule"
  | "callbacks"
  | "campaigns"
  | "templates"
  | "analytics"
  | "settings";

const SECTION_META: Record<
  AdminSection,
  { title: string; subtitle: string }
> = {
  pipeline: {
    title: "Quotes & Bookings",
    subtitle: "View enquiries, edit quotes, check customer replies & confirm bookings",
  },
  schedule: {
    title: "Move Calendar",
    subtitle: "Upcoming move dates, assigned drivers & printable job sheets",
  },
  callbacks: {
    title: "Callback Requests",
    subtitle: "Website contact messages ready to turn into tracked quotes",
  },
  campaigns: {
    title: "Bulk Emails",
    subtitle: "Send seasonal offers or follow-up emails to groups of customers",
  },
  templates: {
    title: "Saved Messages",
    subtitle: "Reusable quote, booking reminder & review request emails",
  },
  analytics: {
    title: "Sales & Discounts",
    subtitle: "Booking figures, advert performance & customer discount codes",
  },
  settings: {
    title: "Office Settings",
    subtitle: "Email test & reply sync, default checklist, spreadsheets & system health",
  },
};

export default function AdminLeadsPage() {
  const [authState, setAuthState] = useState<
    "checking" | "logged_out" | "logged_in"
  >("checking");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [quotes, setQuotes] = useState<QuoteLeadRecord[]>([]);
  const [callbacks, setCallbacks] = useState<CallbackLeadRecord[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogRecord[]>([]);
  const [templates, setTemplates] = useState<EmailTemplateRecord[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [storageMode, setStorageMode] = useState<
    "mysql" | "local-dev-json" | null
  >(null);
  const [defaultChecklist, setDefaultChecklist] = useState<string[]>(
    DEFAULT_MOVE_CHECKLIST_LABELS
  );

  const [activeSection, setActiveSection] = useState<AdminSection>("pipeline");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [loadingLeads, setLoadingLeads] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [convertingCbId, setConvertingCbId] = useState<string | null>(null);
  const [resettingDb, setResettingDb] = useState(false);

  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [syncingReplies, setSyncingReplies] = useState(false);
  const [replySyncMsg, setReplySyncMsg] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  const fetchTemplates = useCallback(async () => {
    const res = await fetch("/api/admin/marketing/templates", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        templates: EmailTemplateRecord[];
      };
      if (data.ok) setTemplates(data.templates || []);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        ok: boolean;
        defaultChecklist?: string[];
      };
      if (data.ok && data.defaultChecklist?.length) {
        setDefaultChecklist(data.defaultChecklist);
      }
    }
  }, []);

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
        emailLogs?: EmailLogRecord[];
        stats: AdminStats;
        storageMode?: "mysql" | "local-dev-json";
      };
      if (data.ok) {
        setQuotes(data.quotes);
        setCallbacks(data.callbacks);
        setEmailLogs(data.emailLogs || []);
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
        setAuthState(data.authenticated ? "logged_in" : "logged_out");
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
      void fetchTemplates();
      void fetchSettings();
    }
  }, [authState, fetchLeads, fetchTemplates, fetchSettings]);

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

  async function handleQuickStatusChange(id: string, status: string) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await fetchLeads();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleDeleteLead(id: string, referenceCode: string) {
    if (!window.confirm(`Permanently delete quote ${referenceCode}?`)) return;
    await fetch(`/api/admin/leads/${id}`, { method: "DELETE" });
    if (activeLeadId === id) setActiveLeadId(null);
    await fetchLeads();
  }

  async function handleConvertCallback(callbackId: string) {
    setConvertingCbId(callbackId);
    try {
      const res = await fetch(`/api/admin/callbacks/${callbackId}/convert`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok: boolean;
        lead?: QuoteLeadRecord;
      };
      if (res.ok && json.ok && json.lead) {
        await fetchLeads();
        setActiveSection("pipeline");
        setActiveLeadId(json.lead.id);
      }
    } finally {
      setConvertingCbId(null);
    }
  }

  async function handleResetDatabase() {
    const typed = window.prompt(
      "WARNING: This permanently deletes ALL quotes, callbacks, email logs, templates, promo codes, and settings and rebuilds all database tables cleanly.\n\nType RESET to confirm:"
    );
    if (typed !== "RESET") return;

    setResettingDb(true);
    try {
      const res = await fetch("/api/admin/database/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "RESET_ALL_DATA" }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        window.alert(data.error || "Database reset failed.");
      } else {
        setActiveLeadId(null);
        await fetchLeads();
        await fetchTemplates();
        await fetchSettings();
      }
    } finally {
      setResettingDb(false);
    }
  }

  async function handleCheckNewReplies() {
    setSyncingReplies(true);
    setReplySyncMsg("");
    try {
      const res = await fetch("/api/admin/email/sync-replies", {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        syncedCount?: number;
      };
      setReplySyncMsg(
        json.message ||
          json.error ||
          "Could not check the inbox right now."
      );
      if (json.syncedCount && json.syncedCount > 0) {
        await fetchLeads();
      }
    } catch {
      setReplySyncMsg("Could not reach the server to check email replies.");
    } finally {
      setSyncingReplies(false);
    }
  }

  const activeLead = quotes.find((q) => q.id === activeLeadId) || null;
  const unreadRepliesCount = quotes.filter((q) => q.hasUnreadReply).length;
  const openCallbacksCount = callbacks.filter(
    (c) => c.status !== "CONVERTED"
  ).length;
  const upcomingBookedCount = quotes.filter(
    (q) =>
      (q.status === "BOOKED" || q.status === "COMPLETED") &&
      /^\d{4}-\d{2}-\d{2}$/.test(q.moveDate)
  ).length;

  if (authState === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
      </div>
    );
  }

  if (authState === "logged_out") {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 bg-slate-50">
        <Card className="w-full max-w-md p-8">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="light" size="lg" />
            <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-brand-purple text-white">
              <Lock className="h-5 w-5 text-brand-orange" />
            </div>
            <h1 className="mt-3 font-heading text-2xl font-bold text-brand-purple">
              Staff Operations &amp; CRM
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Sign in to manage customer quotes, move calendar, emails, and
              payments.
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
              {loggingIn ? "Signing in…" : "Sign In to Operations Hub"}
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

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: typeof List;
    badge?: number;
  }> = [
    {
      id: "pipeline",
      label: "Quotes & Bookings",
      icon: List,
      badge: quotes.length,
    },
    {
      id: "schedule",
      label: "Move Calendar",
      icon: Calendar,
      badge: upcomingBookedCount,
    },
    {
      id: "callbacks",
      label: "Callback Requests",
      icon: Phone,
      badge: openCallbacksCount,
    },
    { id: "campaigns", label: "Bulk Emails", icon: Send },
    { id: "templates", label: "Saved Messages", icon: Mail },
    { id: "analytics", label: "Sales & Discounts", icon: BarChart3 },
    { id: "settings", label: "Office Settings", icon: Settings },
  ];

  const meta = SECTION_META[activeSection];

  const renderNavItems = (closeDrawer?: () => void) =>
    navItems.map((item) => {
      const Icon = item.icon;
      const active = activeSection === item.id;
      return (
        <button
          key={item.id}
          type="button"
          aria-current={active ? "page" : undefined}
          onClick={() => {
            setActiveSection(item.id);
            closeDrawer?.();
          }}
          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
            active
              ? "bg-brand-orange text-white shadow-xs"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </span>
          {item.badge !== undefined && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                active
                  ? "bg-white/25 text-white"
                  : "bg-white/10 text-slate-200"
              }`}
            >
              {item.badge}
            </span>
          )}
        </button>
      );
    });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Mobile/Tablet Sticky Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-brand-purple text-white border-b border-white/10 px-3 py-2.5 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label={mobileNavOpen ? "Close admin menu" : "Open admin menu"}
            aria-expanded={mobileNavOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 transition"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
          <BrandLogo variant="dark" size="sm" showTagline={false} />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-orange px-2.5 py-1.5 text-xs font-bold text-white hover:bg-brand-orange-hover transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Quote</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log Out"
            title="Log Out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white transition"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-brand-purple text-white shadow-2xl flex flex-col justify-between overflow-y-auto border-r border-white/10">
            <div>
              <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
                <BrandLogo
                  variant="dark"
                  size="sm"
                  subtitle="Admin CRM"
                  className="max-w-full"
                />
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close admin menu"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {storageMode === "local-dev-json" && (
                <div className="px-4 pt-3">
                  <span className="inline-block rounded bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    Local Test Mode
                  </span>
                </div>
              )}
              <nav aria-label="Mobile Admin Navigation" className="px-3 py-4 space-y-1">
                {renderNavItems(() => setMobileNavOpen(false))}
              </nav>
            </div>

            <div className="p-4 border-t border-white/10 shrink-0 space-y-2 text-xs text-slate-300">
              {stats && (
                <div className="flex justify-between">
                  <span>Booked Moves</span>
                  <strong className="text-white">{stats.bookedQuotes}</strong>
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                <Link
                  href="/"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Live Site</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 hover:text-brand-orange"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Pinned Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-64 xl:w-[272px] shrink-0 flex-col justify-between bg-brand-purple text-white border-r border-white/10 overflow-y-auto">
        <div className="flex-1 flex flex-col min-h-0">
          <div className="p-4 border-b border-white/10 space-y-2 shrink-0">
            <BrandLogo
              variant="dark"
              size="sm"
              subtitle="Admin CRM"
              className="max-w-full"
            />
            {storageMode === "local-dev-json" && (
              <div>
                <span className="inline-block rounded bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  Local Test Mode
                </span>
              </div>
            )}
          </div>

          <nav
            aria-label="Admin Navigation"
            className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          >
            {renderNavItems()}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 shrink-0 space-y-2 text-xs text-slate-300">
          {stats && (
            <div className="flex justify-between">
              <span>Booked Moves</span>
              <strong className="text-white">{stats.bookedQuotes}</strong>
            </div>
          )}
          <div className="flex items-center justify-between pt-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Live Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 hover:text-brand-orange"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Action Header */}
        <header className="sticky top-[52px] lg:top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-lg sm:text-xl font-bold text-brand-purple">
              {meta.title}
            </h1>
            <p className="text-xs text-slate-500">{meta.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={syncingReplies}
              onClick={() => void handleCheckNewReplies()}
            >
              {syncingReplies ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mail className="h-3.5 w-3.5 text-brand-purple" />
              )}
              <span>
                Check New Replies
                {unreadRepliesCount > 0 ? ` (${unreadRepliesCount})` : ""}
              </span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="hidden lg:inline-flex"
              onClick={() => setManualModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              <span>New Phone Quote</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void fetchLeads();
                void fetchTemplates();
                void fetchSettings();
              }}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingLeads ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {replySyncMsg && (
            <div className="rounded-xl border border-brand-purple/20 bg-white px-4 py-3 text-xs font-medium text-slate-800 shadow-xs flex items-center justify-between gap-3">
              <span>{replySyncMsg}</span>
              <button
                type="button"
                onClick={() => setReplySyncMsg("")}
                className="font-bold text-slate-500 hover:text-slate-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === "pipeline" && (
            <PipelineView
              quotes={quotes}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              savingId={savingId}
              onQuickStatusChange={handleQuickStatusChange}
              onOpenLead={(id) => setActiveLeadId(id)}
            />
          )}

          {activeSection === "schedule" && (
            <DispatchSchedule
              quotes={quotes}
              defaultChecklistLabels={defaultChecklist}
              onOpenLead={(id) => setActiveLeadId(id)}
            />
          )}

          {activeSection === "callbacks" && (
            <div className="space-y-3">
              {callbacks.length === 0 ? (
                <Card className="p-12 text-center text-sm text-slate-500">
                  No callback or contact messages yet.
                </Card>
              ) : (
                callbacks.map((cb) => (
                  <Card
                    key={cb.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="orange">{cb.topic}</Badge>
                        {cb.status === "CONVERTED" && (
                          <Badge variant="green">Added to Quotes</Badge>
                        )}
                        <span className="text-xs text-slate-400">
                          {new Date(cb.createdAt).toLocaleString("en-GB")}
                        </span>
                      </div>
                      <h3 className="font-heading text-base font-bold text-slate-900">
                        {cb.name} — {cb.phone}
                      </h3>
                      {cb.email && (
                        <p className="text-xs text-slate-500">{cb.email}</p>
                      )}
                      {cb.message && (
                        <p className="text-xs text-slate-700 pt-1">{cb.message}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`tel:${cb.phone}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Phone className="h-3.5 w-3.5 text-brand-orange" />
                        <span>Call</span>
                      </a>
                      <a
                        href={getCustomerWhatsAppUrl(
                          cb.phone,
                          `Hi ${cb.name}, thanks for contacting ${BRAND.name} about ${cb.topic}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-whatsapp px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                      {cb.status !== "CONVERTED" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={convertingCbId === cb.id}
                          onClick={() => void handleConvertCallback(cb.id)}
                        >
                          {convertingCbId === cb.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5" />
                          )}
                          <span>Create Quote From Request</span>
                        </Button>
                      )}
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {activeSection === "campaigns" && (
            <CampaignsStudio templates={templates} />
          )}

          {activeSection === "templates" && (
            <TemplatesStudio
              templates={templates}
              onRefreshTemplates={fetchTemplates}
            />
          )}

          {activeSection === "analytics" && <AnalyticsAndPromos />}

          {activeSection === "settings" && (
            <SettingsPanel
              defaultChecklist={defaultChecklist}
              onSavedChecklist={setDefaultChecklist}
              onResetDatabase={handleResetDatabase}
              resettingDb={resettingDb}
              onRepliesSynced={fetchLeads}
            />
          )}
        </main>
      </div>

      {/* Lead CRM & Dispatch Modal */}
      <LeadDetailDialog
        lead={activeLead}
        templates={templates}
        emailLogs={emailLogs}
        defaultChecklistLabels={defaultChecklist}
        onClose={() => setActiveLeadId(null)}
        onLeadUpdated={fetchLeads}
        onDeleteLead={handleDeleteLead}
      />

      {/* Manual Phone/WhatsApp Lead Modal */}
      <ManualLeadDialog
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        onCreated={async (createdId) => {
          await fetchLeads();
          setActiveSection("pipeline");
          setActiveLeadId(createdId);
        }}
      />
    </div>
  );
}
