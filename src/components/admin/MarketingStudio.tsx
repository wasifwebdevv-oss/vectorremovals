"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mail,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import {
  formatEmailStatusLabel,
  type EmailLogRecord,
  type EmailTemplateRecord,
} from "@/components/admin/types";

const FRIENDLY_TAGS: Array<{ label: string; tag: string }> = [
  { label: "Customer First Name", tag: "{{firstName}}" },
  { label: "Quote Number", tag: "{{referenceCode}}" },
  { label: "Move Date", tag: "{{moveDate}}" },
  { label: "Pickup Postcode", tag: "{{fromPostcode}}" },
  { label: "Delivery Postcode", tag: "{{toPostcode}}" },
  { label: "Van & Crew", tag: "{{vehicleLabel}}" },
  { label: "Total Price", tag: "{{totalQuote}}" },
  { label: "Deposit Amount", tag: "{{depositDue}}" },
  { label: "Move-Day Balance", tag: "{{balanceDue}}" },
  { label: "Discount Code", tag: "{{promoCode}}" },
];

function formatCategoryLabel(cat: string): string {
  switch (cat) {
    case "LIFECYCLE":
      return "Booking & Move Day";
    case "SALES":
      return "Follow-Up & Quotes";
    case "PROMO":
      return "Special Offers";
    case "REVIEW":
      return "Review Requests";
    default:
      return cat;
  }
}

interface CampaignsResponse {
  ok: boolean;
  segmentCounts: Record<string, number>;
  logs: EmailLogRecord[];
  unsubscribedCount: number;
}

const SEGMENTS = [
  {
    key: "UNPAID_QUOTES",
    label: "Quotes Waiting for Deposit",
    desc: "Customers who received a quote but haven't paid a deposit yet",
  },
  {
    key: "CUSTOM_PENDING",
    label: "Large / Custom Quotes Pending",
    desc: "4+ bed houses, offices, long distance, or heavy items",
  },
  {
    key: "BOOKED_UPCOMING",
    label: "Upcoming Booked Moves",
    desc: "Confirmed customers preparing for move day",
  },
  {
    key: "COMPLETED_REVIEW",
    label: "Completed Moves (Ask for Review)",
    desc: "Finished jobs — great for Google review requests",
  },
  {
    key: "GOOGLE_ADS_LEADS",
    label: "Customers From Google Ads",
    desc: "Enquiries that came through Google search adverts",
  },
  {
    key: "ALL_OPTED_IN",
    label: "All Subscribed Customers",
    desc: "Every customer who agreed to receive emails",
  },
] as const;

export function CampaignsStudio({
  templates,
}: {
  templates: EmailTemplateRecord[];
}) {
  const [segment, setSegment] = useState<string>("UNPAID_QUOTES");
  const [postcodePrefix, setPostcodePrefix] = useState("");
  const [campaignName, setCampaignName] = useState("Midweek Saver Recovery");
  const [promoCode, setPromoCode] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("midweek-promo");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");

  const [segmentCounts, setSegmentCounts] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<EmailLogRecord[]>([]);
  const [unsubscribedCount, setUnsubscribedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [resultMsg, setResultMsg] = useState("");

  const fetchCampaignData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/marketing/campaigns", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as CampaignsResponse;
        setSegmentCounts(data.segmentCounts || {});
        setLogs(data.logs || []);
        setUnsubscribedCount(data.unsubscribedCount || 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCampaignData();
  }, [fetchCampaignData]);

  useEffect(() => {
    if (templates.length === 0) return;
    const match =
      templates.find((t) => t.slug === selectedSlug) || templates[0];
    if (match && !subject) {
      setSelectedSlug(match.slug);
      setSubject(match.subject);
      setBodyText(match.bodyText);
    }
  }, [templates, selectedSlug, subject]);

  function applyTemplate(slug: string) {
    setSelectedSlug(slug);
    const tpl = templates.find((t) => t.slug === slug);
    if (tpl) {
      setSubject(tpl.subject);
      setBodyText(tpl.bodyText);
    }
  }

  async function handleSendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    const targeted = segmentCounts[segment] ?? 0;
    if (
      !window.confirm(
        `Send campaign "${campaignName}" to segment ${segment} (approx. ${targeted} opted-in leads)?`
      )
    ) {
      return;
    }

    setSending(true);
    setResultMsg("");
    try {
      const res = await fetch("/api/admin/marketing/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          segment,
          campaignName,
          templateSlug: selectedSlug,
          subject,
          bodyText,
          promoCode: promoCode.trim() || undefined,
          postcodePrefix: postcodePrefix.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        targetedCount?: number;
        sentCount?: number;
        loggedDevCount?: number;
        failedCount?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setResultMsg(json.error || "Broadcast failed.");
      } else {
        setResultMsg(
          `Sent: ${json.sentCount} • Test mode: ${json.loggedDevCount} • Failed: ${json.failedCount} (out of ${json.targetedCount} customers)`
        );
        await fetchCampaignData();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Broadcast Composer */}
      <Card className="lg:col-span-7 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-purple flex items-center gap-2">
              <Send className="h-4 w-4 text-brand-orange" />
              <span>Send Group Emails</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Email a group of customers at once. Unsubscribe link is added automatically. ({unsubscribedCount} opted out)
            </p>
          </div>
        </div>

        <form onSubmit={handleSendBroadcast} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SEGMENTS.map((seg) => {
              const count = segmentCounts[seg.key] ?? 0;
              const active = segment === seg.key;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setSegment(seg.key)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-brand-orange bg-orange-50/70"
                      : "border-slate-200 bg-white hover:border-brand-purple/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-brand-purple">
                      {seg.label}
                    </span>
                    <Badge variant={active ? "orange" : "slate"}>{count}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">{seg.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Campaign Name *
              </label>
              <Input
                required
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Load Template
              </label>
              <Select
                value={selectedSlug}
                onChange={(e) => applyTemplate(e.target.value)}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Area Filter
                </label>
                <Input
                  value={postcodePrefix}
                  onChange={(e) => setPostcodePrefix(e.target.value)}
                  placeholder="e.g. SW"
                  className="uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Promo Tag
                </label>
                <Input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="SAVE10"
                  className="uppercase"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Email Subject *
            </label>
            <Input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="text-xs font-semibold uppercase text-slate-600">
                Email Body *
              </label>
              <div className="flex flex-wrap gap-1">
                {FRIENDLY_TAGS.slice(0, 6).map((item) => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => setBodyText((b) => `${b} ${item.tag}`)}
                    className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-brand-purple hover:bg-orange-100"
                  >
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>
            <Textarea
              required
              rows={8}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
            />
          </div>

          {resultMsg && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{resultMsg}</span>
            </p>
          )}

          <Button type="submit" size="lg" disabled={sending} className="w-full">
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending Broadcast…</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>
                  Send Campaign to {segmentCounts[segment] ?? 0} Recipients
                </span>
              </>
            )}
          </Button>
        </form>
      </Card>

      {/* Right 5 Cols: Recent Email Logs */}
      <Card className="lg:col-span-5 p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="font-heading text-base font-bold text-brand-purple flex items-center gap-2">
            <Mail className="h-4 w-4 text-brand-orange" />
            <span>Message History ({logs.length})</span>
          </h3>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
        </div>

        {logs.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No emails sent yet. Open a job to email a customer or send a group offer here.
          </p>
        ) : (
          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 truncate">
                    {log.toName || log.toEmail}
                  </span>
                  <Badge
                    variant={
                      log.status === "SENT"
                        ? "green"
                        : log.status === "FAILED"
                        ? "orange"
                        : "slate"
                    }
                  >
                    {formatEmailStatusLabel(log.status, log.direction)}
                  </Badge>
                </div>
                <p className="font-semibold text-brand-purple truncate">
                  {log.subject}
                </p>
                <p className="text-[11px] text-slate-500">
                  {log.toEmail} •{" "}
                  {log.campaignName || log.templateSlug || "Direct Email"} •{" "}
                  {new Date(log.createdAt).toLocaleString("en-GB")}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function TemplatesStudio({
  templates,
  onRefreshTemplates,
}: {
  templates: EmailTemplateRecord[];
  onRefreshTemplates: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string>("");
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("LIFECYCLE");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  function selectTemplate(tpl: EmailTemplateRecord) {
    setEditingId(tpl.id);
    setSlug(tpl.slug);
    setName(tpl.name);
    setCategory(tpl.category);
    setSubject(tpl.subject);
    setBodyText(tpl.bodyText);
    setFeedback("");
  }

  function startNewTemplate() {
    setEditingId("");
    setSlug("");
    setName("");
    setCategory("LIFECYCLE");
    setSubject("");
    setBodyText("");
    setFeedback("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");
    try {
      const autoSlug =
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60) || `template-${Date.now()}`;

      const res = editingId
        ? await fetch("/api/admin/marketing/templates", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: editingId,
              name,
              category,
              subject,
              bodyText,
            }),
          })
        : await fetch("/api/admin/marketing/templates", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              slug: slug || autoSlug,
              name,
              category,
              subject,
              bodyText,
            }),
          });
      if (res.ok) {
        await onRefreshTemplates();
        setFeedback("Template saved cleanly.");
      } else {
        setFeedback("Failed to save template.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this email template?")) return;
    await fetch(`/api/admin/marketing/templates?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (editingId === id) startNewTemplate();
    await onRefreshTemplates();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <Card className="lg:col-span-5 p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-heading text-base font-bold text-brand-purple">
            Saved Message Templates ({templates.length})
          </h2>
          <Button type="button" size="sm" variant="outline" onClick={startNewTemplate}>
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </Button>
        </div>

        <div className="space-y-2">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className={`rounded-xl border p-3 flex items-start justify-between gap-2 ${
                editingId === tpl.id
                  ? "border-brand-orange bg-orange-50/70"
                  : "border-slate-200 bg-white hover:border-brand-purple/40"
              }`}
            >
              <button
                type="button"
                onClick={() => selectTemplate(tpl)}
                className="text-left flex-1 min-w-0"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="purple">{formatCategoryLabel(tpl.category)}</Badge>
                  <span className="font-heading text-xs font-bold text-slate-900 truncate">
                    {tpl.name}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 truncate">
                  {tpl.subject}
                </p>
              </button>
              <button
                type="button"
                aria-label={`Delete template ${tpl.name}`}
                onClick={() => void handleDelete(tpl.id)}
                className="text-slate-400 hover:text-red-600 p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="lg:col-span-7 p-5 sm:p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <h3 className="font-heading text-lg font-bold text-brand-purple">
            {editingId ? "Edit Saved Message" : "Create New Saved Message"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Message Title *
              </label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 48h Move-Day Reminder"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Category
              </label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="LIFECYCLE">Booking &amp; Move Day</option>
                <option value="SALES">Follow-Up &amp; Quotes</option>
                <option value="PROMO">Special Offers</option>
                <option value="REVIEW">Review Requests</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Subject Line *
            </label>
            <Input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-slate-600">
              Auto-Fill Details (Click to add into message)
            </p>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {FRIENDLY_TAGS.map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setBodyText((b) => `${b} ${item.tag}`)}
                  className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-brand-purple hover:bg-orange-100"
                >
                  + {item.label}
                </button>
              ))}
            </div>
            <Textarea
              required
              rows={9}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
            />
          </div>

          {feedback && (
            <p className="text-xs font-semibold text-emerald-700">{feedback}</p>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save Template"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
