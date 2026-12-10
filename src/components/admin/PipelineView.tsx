"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Kanban,
  List,
  MessageCircle,
  Phone,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { getCustomerWhatsAppUrl } from "@/config/brand";
import { Badge, Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/FormControls";
import {
  PIPELINE_STATUSES,
  STAGE_LABELS,
  formatPackageLabel,
  formatPaymentBadge,
  formatShortMoveDate,
  getLeadDisplayValueGbp,
  getVanCapacityStatus,
  type PipelineStatus,
  type QuoteLeadRecord,
} from "@/components/admin/types";

export type PipelineHotFilter =
  | "ALL"
  | "UNREAD"
  | "NEW"
  | "PRICE_CHECKED"
  | "DEPOSIT_PAID"
  | "PREAUTH"
  | "UNPAID"
  | "CUSTOM"
  | "FOLLOWUP"
  | "CLEARANCE";

interface PipelineViewProps {
  quotes: QuoteLeadRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  savingId: string | null;
  onQuickStatusChange: (id: string, status: string) => Promise<void>;
  onOpenLead: (id: string) => void;
}

export function PipelineView({
  quotes,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  savingId,
  onQuickStatusChange,
  onOpenLead,
}: PipelineViewProps) {
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [hotFilter, setHotFilter] = useState<PipelineHotFilter>("ALL");

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const counts = useMemo(() => {
    const unread = quotes.filter((q) => Boolean(q.hasUnreadReply)).length;
    const newCount = quotes.filter((q) => q.status === "NEW").length;
    const priceChecked = quotes.filter((q) => q.status === "PRICE_CHECKED").length;
    const depositPaid = quotes.filter(
      (q) => q.paymentStatus === "PAID" || q.paymentStatus === "SIMULATED_PAID"
    ).length;
    const preAuth = quotes.filter(
      (q) => q.paymentStatus === "PRE_AUTHORIZED"
    ).length;
    const unpaid = quotes.filter(
      (q) =>
        (q.status === "NEW" || q.status === "CONTACTED" || q.status === "QUOTED") &&
        (q.paymentStatus === "UNPAID" || q.paymentStatus === "REFUNDED")
    ).length;
    const custom = quotes.filter(
      (q) =>
        (q.isCustomQuote || q.paymentStatus === "CUSTOM_PENDING") &&
        q.status !== "BOOKED" &&
        q.status !== "COMPLETED" &&
        q.status !== "LOST"
    ).length;
    const overdue = quotes.filter(
      (q) =>
        Boolean(q.followUpDate) &&
        q.followUpDate! <= todayIso &&
        q.status !== "BOOKED" &&
        q.status !== "COMPLETED" &&
        q.status !== "LOST"
    ).length;
    const clearance = quotes.filter((q) => q.needsClearanceCrossSell).length;
    return {
      unread,
      newCount,
      priceChecked,
      depositPaid,
      preAuth,
      unpaid,
      custom,
      overdue,
      clearance,
    };
  }, [quotes, todayIso]);

  const filteredQuotes = useMemo(() => {
    switch (hotFilter) {
      case "UNREAD":
        return quotes.filter((q) => Boolean(q.hasUnreadReply));
      case "NEW":
        return quotes.filter((q) => q.status === "NEW");
      case "PRICE_CHECKED":
        return quotes.filter((q) => q.status === "PRICE_CHECKED");
      case "DEPOSIT_PAID":
        return quotes.filter(
          (q) =>
            q.paymentStatus === "PAID" || q.paymentStatus === "SIMULATED_PAID"
        );
      case "PREAUTH":
        return quotes.filter((q) => q.paymentStatus === "PRE_AUTHORIZED");
      case "UNPAID":
        return quotes.filter(
          (q) =>
            (q.status === "NEW" ||
              q.status === "CONTACTED" ||
              q.status === "QUOTED") &&
            (q.paymentStatus === "UNPAID" || q.paymentStatus === "REFUNDED")
        );
      case "CUSTOM":
        return quotes.filter(
          (q) =>
            (q.isCustomQuote || q.paymentStatus === "CUSTOM_PENDING") &&
            q.status !== "BOOKED" &&
            q.status !== "COMPLETED" &&
            q.status !== "LOST"
        );
      case "FOLLOWUP":
        return quotes.filter(
          (q) =>
            Boolean(q.followUpDate) &&
            q.followUpDate! <= todayIso &&
            q.status !== "BOOKED" &&
            q.status !== "COMPLETED" &&
            q.status !== "LOST"
        );
      case "CLEARANCE":
        return quotes.filter((q) => q.needsClearanceCrossSell);
      default:
        return quotes;
    }
  }, [quotes, hotFilter, todayIso]);

  const filterPills: Array<{
    key: PipelineHotFilter;
    label: string;
    count: number;
    urgent?: boolean;
  }> = [
    { key: "ALL", label: "All Quotes", count: quotes.length },
    {
      key: "UNREAD",
      label: "Unread Replies",
      count: counts.unread,
      urgent: counts.unread > 0,
    },
    { key: "NEW", label: "New Enquiries", count: counts.newCount, urgent: counts.newCount > 0 },
    {
      key: "PRICE_CHECKED",
      label: "Missed / Price Checked",
      count: counts.priceChecked,
      urgent: counts.priceChecked > 0,
    },
    {
      key: "DEPOSIT_PAID",
      label: "Deposit Paid (Balance Due)",
      count: counts.depositPaid,
    },
    ...(counts.preAuth > 0
      ? [
          {
            key: "PREAUTH" as PipelineHotFilter,
            label: "Legacy Holds (Action)",
            count: counts.preAuth,
            urgent: true,
          },
        ]
      : []),
    { key: "UNPAID", label: "Waiting for Deposit", count: counts.unpaid },
    { key: "CUSTOM", label: "Needs Manual Price", count: counts.custom },
    {
      key: "FOLLOWUP",
      label: "Follow-Up Due",
      count: counts.overdue,
      urgent: counts.overdue > 0,
    },
    { key: "CLEARANCE", label: "Wants Clearance Quote", count: counts.clearance },
  ];

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills.map((pill) => {
            const active = hotFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setHotFilter(pill.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-brand-purple text-white"
                    : pill.urgent
                    ? "bg-orange-50 text-brand-orange border border-orange-200 hover:bg-orange-100"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-white text-slate-700"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search customer name, quote number, postcode, driver…"
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter by stage"
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              className="w-44"
            >
              <option value="ALL">All Stages</option>
              {PIPELINE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STAGE_LABELS[st as PipelineStatus]}
                </option>
              ))}
            </Select>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === "list"
                    ? "bg-white text-brand-purple shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === "kanban"
                    ? "bg-white text-brand-purple shadow-xs"
                    : "text-slate-600"
                }`}
              >
                <Kanban className="h-3.5 w-3.5" />
                <span>Board</span>
              </button>
            </div>
          </div>
        </div>
      </Card>

      {filteredQuotes.length === 0 ? (
        <Card className="p-12 text-center text-sm text-slate-500">
          No quotes match this filter yet. Click{" "}
          <strong className="text-brand-purple">+ New Phone Quote</strong> above or submit a quote on{" "}
          <Link href="/quote" className="font-semibold text-brand-orange underline">
            the website quote form
          </Link>
          .
        </Card>
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7 gap-3 items-start">
          {PIPELINE_STATUSES.map((stage) => {
            const stageLeads = filteredQuotes.filter((q) => q.status === stage);
            const stageSum = stageLeads.reduce(
              (acc, item) => acc + (getLeadDisplayValueGbp(item) ?? 0),
              0
            );

            return (
              <div
                key={stage}
                className="rounded-xl border border-slate-200 bg-slate-100/80 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 gap-1">
                  <p className="font-heading text-xs font-extrabold text-brand-purple truncate">
                    {STAGE_LABELS[stage]} ({stageLeads.length})
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 shrink-0">
                    £{stageSum.toFixed(0)}
                  </p>
                </div>

                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-0.5">
                  {stageLeads.map((lead) => {
                    const val = getLeadDisplayValueGbp(lead);
                    const payBadge = formatPaymentBadge(lead.paymentStatus);
                    return (
                      <div
                        key={lead.id}
                        className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-brand-purple">
                            {lead.referenceCode}
                          </span>
                          <span className="font-bold text-emerald-700">
                            {val !== null ? `£${val.toFixed(0)}` : "Manual"}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900 truncate">
                          {lead.fullName}
                        </p>
                        {lead.status === "PRICE_CHECKED" && (
                          <span className="inline-block rounded bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Price Checked
                          </span>
                        )}
                        <p className="text-[11px] text-slate-600">
                          {lead.fromPostcode} → {lead.toPostcode}
                        </p>
                        {getVanCapacityStatus(
                          lead.moveType,
                          lead.inventoryVolumeM3,
                          lead.vanSize
                        ).isOverloaded && (
                          <span className="inline-block rounded bg-red-100 border border-red-200 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                            Van Overload (+
                            {
                              getVanCapacityStatus(
                                lead.moveType,
                                lead.inventoryVolumeM3,
                                lead.vanSize
                              ).overByM3
                            }{" "}
                            m³)
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                          <span>{formatShortMoveDate(lead.moveDate)}</span>
                          <span className="font-semibold text-slate-700">
                            {payBadge.label}
                          </span>
                        </div>
                        <div className="pt-1 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenLead(lead.id)}
                            className="rounded bg-brand-purple px-2.5 py-1 text-[10px] font-bold text-white hover:bg-brand-orange transition"
                          >
                            Edit / Open
                          </button>
                          <select
                            aria-label={`Move ${lead.referenceCode} stage`}
                            value={lead.status}
                            disabled={savingId === lead.id}
                            onChange={(e) =>
                              void onQuickStatusChange(lead.id, e.target.value)
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] max-w-[96px]"
                          >
                            {PIPELINE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {STAGE_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <Card className="hidden lg:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-3 pl-4 pr-3">Customer &amp; Ref</th>
                    <th className="py-3 px-3">Move Date &amp; Route</th>
                    <th className="py-3 px-3">Size &amp; Crew</th>
                    <th className="py-3 px-3">Price &amp; Payment</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotes.map((lead) => {
                    const value = getLeadDisplayValueGbp(lead);
                    const payBadge = formatPaymentBadge(lead.paymentStatus);
                    const isOverdue =
                      Boolean(lead.followUpDate) &&
                      lead.followUpDate! <= todayIso &&
                      lead.status !== "BOOKED" &&
                      lead.status !== "COMPLETED" &&
                      lead.status !== "LOST";

                    return (
                      <tr
                        key={lead.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 pl-4 pr-3 align-top">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-brand-purple">
                              {lead.referenceCode}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {lead.fullName}
                            </span>
                            {lead.status === "PRICE_CHECKED" && (
                              <span className="rounded bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                Price Checked
                              </span>
                            )}
                            {lead.hasUnreadReply && (
                              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                New Reply
                              </span>
                            )}
                            {isOverdue && (
                              <span
                                title={`Follow-up due ${lead.followUpDate}`}
                                className="inline-flex items-center gap-0.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700 border border-red-200"
                              >
                                <AlertCircle className="h-2.5 w-2.5" />
                                Follow Up
                              </span>
                            )}
                            {lead.needsClearanceCrossSell && (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                                Clearance
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {lead.phone}
                            {lead.internalNotes ? (
                              <span className="ml-2 text-slate-400">
                                • {lead.internalNotes.slice(0, 40)}
                                {lead.internalNotes.length > 40 ? "…" : ""}
                              </span>
                            ) : null}
                          </p>
                        </td>

                        <td className="py-3 px-3 align-top">
                          <p className="font-semibold text-slate-800">
                            {formatShortMoveDate(lead.moveDate)}
                            <span className="ml-1 font-normal text-slate-500">
                              • {lead.preferredTime.split(" ")[0]}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">
                            {lead.fromPostcode} → {lead.toPostcode}
                            {lead.distanceMiles !== null ? ` (${lead.distanceMiles} mi)` : ""}
                          </p>
                        </td>

                        <td className="py-3 px-3 align-top">
                          <p className="font-medium text-slate-800">
                            {lead.pickupPropertyType || lead.moveType}
                            {lead.inventoryVolumeM3 ? ` • ${lead.inventoryVolumeM3} m³` : ""}
                          </p>
                          {getVanCapacityStatus(
                            lead.moveType,
                            lead.inventoryVolumeM3,
                            lead.vanSize
                          ).isOverloaded && (
                            <span className="mt-1 inline-block rounded bg-red-100 border border-red-200 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                              Van Overload (+
                              {
                                getVanCapacityStatus(
                                  lead.moveType,
                                  lead.inventoryVolumeM3,
                                  lead.vanSize
                                ).overByM3
                              }{" "}
                              m³)
                            </span>
                          )}
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {lead.vehicleLabel || formatPackageLabel(lead.packageTier)}
                            {lead.assignedDriver ? (
                              <span className="ml-1.5 font-semibold text-brand-purple">
                                • {lead.assignedDriver}
                              </span>
                            ) : null}
                          </p>
                        </td>

                        <td className="py-3 px-3 align-top">
                          <div className="flex items-center gap-2">
                            <span className="font-heading text-sm font-bold text-slate-900">
                              {value !== null ? `£${value.toFixed(0)}` : "Manual"}
                            </span>
                            <Badge variant={payBadge.variant}>{payBadge.label}</Badge>
                          </div>
                          {lead.depositDueGbp !== null && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Deposit £{lead.depositDueGbp.toFixed(0)} • Move Day £
                              {(lead.balanceDueGbp ?? 0).toFixed(0)}
                            </p>
                          )}
                        </td>

                        <td className="py-3 px-3 align-top">
                          <select
                            aria-label={`Status for ${lead.referenceCode}`}
                            value={lead.status}
                            disabled={savingId === lead.id}
                            onChange={(e) =>
                              void onQuickStatusChange(lead.id, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-purple focus:outline-none"
                          >
                            {PIPELINE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {STAGE_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 pl-3 pr-4 align-top text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`tel:${lead.phone}`}
                              title={`Call ${lead.phone}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-brand-purple"
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                            <a
                              href={getCustomerWhatsAppUrl(
                                lead.phone,
                                `Hi ${lead.fullName}, regarding your Vectoremovals move (${lead.referenceCode}).`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`WhatsApp ${lead.phone}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLead(lead.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-orange transition"
                            >
                              <SlidersHorizontal className="h-3 w-3" />
                              <span>Edit / Open</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3 lg:hidden">
            {filteredQuotes.map((lead) => {
              const value = getLeadDisplayValueGbp(lead);
              const payBadge = formatPaymentBadge(lead.paymentStatus);
              return (
                <Card key={lead.id} className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="purple">{lead.referenceCode}</Badge>
                      <span className="font-bold text-slate-900">{lead.fullName}</span>
                      {lead.status === "PRICE_CHECKED" && (
                        <span className="rounded bg-amber-100 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          Price Checked
                        </span>
                      )}
                      {lead.hasUnreadReply && (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Reply
                        </span>
                      )}
                    </div>
                    <Badge variant={payBadge.variant}>{payBadge.label}</Badge>
                  </div>
                  {getVanCapacityStatus(
                    lead.moveType,
                    lead.inventoryVolumeM3,
                    lead.vanSize
                  ).isOverloaded && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                      Van Overload (+
                      {
                        getVanCapacityStatus(
                          lead.moveType,
                          lead.inventoryVolumeM3,
                          lead.vanSize
                        ).overByM3
                      }{" "}
                      m³ over capacity)
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {lead.fromPostcode} → {lead.toPostcode} •{" "}
                      {formatShortMoveDate(lead.moveDate)}
                    </span>
                    <span className="font-heading text-sm font-bold text-brand-purple">
                      {value !== null ? `£${value.toFixed(0)}` : "Manual"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <select
                      aria-label={`Status for ${lead.referenceCode}`}
                      value={lead.status}
                      disabled={savingId === lead.id}
                      onChange={(e) =>
                        void onQuickStatusChange(lead.id, e.target.value)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold"
                    >
                      {PIPELINE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onOpenLead(lead.id)}
                      className="rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Edit / Open
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
