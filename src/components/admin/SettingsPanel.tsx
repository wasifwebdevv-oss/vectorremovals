"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Server,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { DEFAULT_MOVE_CHECKLIST_LABELS } from "@/components/admin/types";

interface SystemStatusInfo {
  storageMode: string;
  stripeMode: string;
  stripeWebhookConfigured?: boolean;
  smtpConfigured: boolean;
  emailProvider?: string;
  imapConfigured?: boolean;
  inboundWebhookConfigured?: boolean;
  quoteTestMode: boolean;
}

interface SettingsPanelProps {
  defaultChecklist: string[];
  onSavedChecklist: (next: string[]) => void;
  onResetDatabase: () => Promise<void>;
  resettingDb: boolean;
  onRepliesSynced?: () => Promise<void>;
}

export function SettingsPanel({
  defaultChecklist,
  onSavedChecklist,
  onResetDatabase,
  resettingDb,
  onRepliesSynced,
}: SettingsPanelProps) {
  const [items, setItems] = useState<string[]>(defaultChecklist);
  const [newItemText, setNewItemText] = useState("");
  const [systemStatus, setSystemStatus] = useState<SystemStatusInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [testEmailTo, setTestEmailTo] = useState<string>(BRAND.email);
  const [sendingTest, setSendingTest] = useState(false);
  const [syncingInbox, setSyncingInbox] = useState(false);
  const [emailStatusMsg, setEmailStatusMsg] = useState("");
  const [testingStripe, setTestingStripe] = useState(false);
  const [stripeTestMsg, setStripeTestMsg] = useState("");

  useEffect(() => {
    setItems(defaultChecklist);
  }, [defaultChecklist]);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok && active) {
        const data = (await res.json()) as {
          ok: boolean;
          defaultChecklist: string[];
          systemStatus: SystemStatusInfo;
        };
        if (data.ok) {
          setItems(data.defaultChecklist);
          setSystemStatus(data.systemStatus);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function handleAddItem() {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    setItems((prev) => [...prev, trimmed]);
    setNewItemText("");
    setFeedback("");
  }

  async function handleSaveDefaults() {
    const cleaned = items.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultChecklist: cleaned }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        defaultChecklist?: string[];
        error?: string;
      };
      if (res.ok && data.ok && data.defaultChecklist) {
        setItems(data.defaultChecklist);
        onSavedChecklist(data.defaultChecklist);
        setFeedback("Default move-day checklist saved for all new jobs.");
      } else {
        setFeedback(data.error || "Could not save settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTestEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!testEmailTo.trim()) return;
    setSendingTest(true);
    setEmailStatusMsg("");
    try {
      const res = await fetch("/api/admin/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toEmail: testEmailTo.trim() }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string; error?: string };
      setEmailStatusMsg(json.message || json.error || "Test completed.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSyncInboxNow() {
    setSyncingInbox(true);
    setEmailStatusMsg("");
    try {
      const res = await fetch("/api/admin/email/sync-replies", {
        method: "POST",
      });
      const json = (await res.json()) as { message?: string; syncedCount?: number };
      setEmailStatusMsg(json.message || "Inbox check finished.");
      if (json.syncedCount && json.syncedCount > 0 && onRepliesSynced) {
        await onRepliesSynced();
      }
    } finally {
      setSyncingInbox(false);
    }
  }

  async function handleTestStripe() {
    setTestingStripe(true);
    setStripeTestMsg("");
    try {
      const res = await fetch("/api/admin/stripe/test", { method: "POST" });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      setStripeTestMsg(
        json.message ||
          json.error ||
          "Could not check Stripe connection right now."
      );
    } finally {
      setTestingStripe(false);
    }
  }

  const emailProviderLabel =
    systemStatus?.emailProvider === "resend"
      ? "Resend Live Email Connected ✓"
      : systemStatus?.emailProvider === "hostinger_smtp"
      ? "Hostinger Business Email Connected ✓"
      : systemStatus?.emailProvider === "smtp"
      ? "Office Email Connected ✓"
      : "Test Mode Only (Add Hostinger email login on server to send live)";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Default Checklist + Email Connection & Reply Test */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-brand-purple">
                  Default Move-Day Checklist
                </h2>
                <p className="text-xs text-slate-500">
                  Every new booking starts with these tasks (staff can still edit any job individually)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setItems([...DEFAULT_MOVE_CHECKLIST_LABELS]);
                  setFeedback("");
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-purple"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Built-in List</span>
              </button>
            </div>

            <div className="space-y-2">
              {items.map((label, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-5 text-center text-xs font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <Input
                    value={label}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = e.target.value;
                      setItems(next);
                    }}
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    aria-label="Remove item"
                    className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <Input
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddItem();
                  }
                }}
                placeholder="Add default task (e.g. Confirm ULEZ / congestion charge)…"
              />
              <Button type="button" variant="secondary" onClick={handleAddItem}>
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </Button>
            </div>

            {feedback && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>{feedback}</span>
              </p>
            )}

            <div className="pt-2">
              <Button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveDefaults()}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Save Default Checklist</span>
              </Button>
            </div>
          </Card>

          {/* Email Sending & Hostinger Reply Sync Test */}
          <Card className="p-6 space-y-4">
            <div className="flex items-start gap-2.5">
              <Mail className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
              <div>
                <h2 className="font-heading text-base font-bold text-brand-purple">
                  Office Email &amp; Customer Reply Sync
                </h2>
                <p className="text-xs text-slate-500">
                  Emails go out through your Hostinger mailbox; customer replies pull back into Quotes &amp; Bookings automatically.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-1">
              <p>
                <strong>Sending Status:</strong> {emailProviderLabel}
              </p>
              <p>
                <strong>Reply Sync Status:</strong>{" "}
                {systemStatus?.imapConfigured
                  ? "Hostinger Inbox Connected ✓"
                  : "Not connected yet (uses your Hostinger email login on live server)"}
              </p>
            </div>

            <form onSubmit={handleSendTestEmail} className="flex flex-wrap gap-2">
              <Input
                type="email"
                required
                value={testEmailTo}
                onChange={(e) => setTestEmailTo(e.target.value)}
                placeholder="your-email@example.co.uk"
                className="flex-1 min-w-[200px]"
              />
              <Button type="submit" size="sm" disabled={sendingTest}>
                {sendingTest ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                <span>Send Test Email</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={syncingInbox}
                onClick={() => void handleSyncInboxNow()}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingInbox ? "animate-spin" : ""}`} />
                <span>Check Inbox Replies Now</span>
              </Button>
            </form>

            {emailStatusMsg && (
              <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                {emailStatusMsg}
              </p>
            )}
          </Card>
        </div>

        {/* Right 5 Cols: Downloads, System Health & Danger Zone */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-3">
            <h2 className="font-heading text-base font-bold text-brand-purple">
              Spreadsheet Downloads
            </h2>
            <p className="text-xs text-slate-500">
              Download your customer quotes for Excel or upload booked jobs to Google Ads.
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <a
                href="/api/admin/leads/export"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-purple px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-orange transition"
              >
                <Download className="h-4 w-4" />
                <span>Download All Quotes (Excel / CSV)</span>
              </a>
              <a
                href="/api/admin/leads/export-google-ads"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4 text-brand-orange" />
                <span>Download Google Ads Booking Report</span>
              </a>
            </div>
          </Card>

          <Card className="p-6 space-y-3 text-xs">
            <h2 className="font-heading text-base font-bold text-brand-purple flex items-center gap-2">
              <Server className="h-4 w-4 text-brand-orange" />
              <span>System Health</span>
            </h2>
            <div className="space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span>Database</span>
                <strong>
                  {systemStatus?.storageMode === "mysql"
                    ? "Live Hostinger MySQL"
                    : "Local Test Storage"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Card Payments</span>
                <strong>
                  {systemStatus?.stripeMode === "live"
                    ? "Live Stripe Active"
                    : systemStatus?.stripeMode === "stripe_test"
                    ? "Stripe Test Cards"
                    : "Local Simulator"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Stripe Webhook</span>
                <strong>
                  {systemStatus?.stripeWebhookConfigured
                    ? "Connected ✓"
                    : "Not Set Yet"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Email Sending</span>
                <strong>{systemStatus?.smtpConfigured ? "Connected ✓" : "Test Mode"}</strong>
              </div>
              <div className="flex justify-between">
                <span>Website Form Test Bar</span>
                <strong>{systemStatus?.quoteTestMode ? "Shown (Testing)" : "Hidden (Live Ready)"}</strong>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={testingStripe}
                onClick={() => void handleTestStripe()}
                className="w-full"
              >
                {testingStripe ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-brand-orange" />
                )}
                <span>Test Stripe Connection</span>
              </Button>
              {stripeTestMsg && (
                <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800">
                  {stripeTestMsg}
                </p>
              )}
            </div>
          </Card>

          {systemStatus?.storageMode === "local-dev-json" ? (
            <Card className="p-6 border-red-200 bg-red-50/60 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-red-900">
                    Danger Zone: Reset Local Test Data
                  </h2>
                  <p className="mt-1 text-xs text-red-800">
                    Clears local dev test storage (.local-dev-store.json) only and saves a .local-dev-store.backup.json copy before resetting.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={resettingDb}
                onClick={() => void onResetDatabase()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{resettingDb ? "Rebuilding…" : "Reset Local Test Data"}</span>
              </button>
            </Card>
          ) : (
            <Card className="p-6 border-emerald-200 bg-emerald-50/70 space-y-2">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
                <div>
                  <h2 className="font-heading text-sm font-bold text-emerald-900">
                    Live Data Protection Active
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                    Destructive database resets are disabled on live MySQL. Code deployments only apply non-destructive additive schema updates so real customer quotes, callbacks, emails, and settings are never wiped.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
