"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Download,
  Loader2,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import {
  STAGE_LABELS,
  type AnalyticsPayload,
  type PipelineStatus,
  type PromoCodeRecord,
} from "@/components/admin/types";

export function AnalyticsAndPromos() {
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [promos, setPromos] = useState<PromoCodeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [newCode, setNewCode] = useState("");
  const [newType, setNewType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [newValue, setNewValue] = useState("10");
  const [newMinOrder, setNewMinOrder] = useState("300");
  const [savingPromo, setSavingPromo] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, pRes] = await Promise.all([
        fetch("/api/admin/marketing/analytics", { cache: "no-store" }),
        fetch("/api/admin/marketing/promos", { cache: "no-store" }),
      ]);
      if (aRes.ok) {
        const aJson = (await aRes.json()) as AnalyticsPayload & { ok: boolean };
        setAnalytics(aJson);
      }
      if (pRes.ok) {
        const pJson = (await pRes.json()) as { ok: boolean; promos: PromoCodeRecord[] };
        setPromos(pJson.promos || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode.trim()) return;
    setSavingPromo(true);
    try {
      const res = await fetch("/api/admin/marketing/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode.trim().toUpperCase(),
          discountType: newType,
          discountValue: Number(newValue) || 10,
          minOrderGbp: Number(newMinOrder) || 0,
        }),
      });
      if (res.ok) {
        setNewCode("");
        await loadAll();
      }
    } finally {
      setSavingPromo(false);
    }
  }

  async function handleTogglePromo(promo: PromoCodeRecord) {
    await fetch("/api/admin/marketing/promos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: promo.id, isActive: !promo.isActive }),
    });
    await loadAll();
  }

  async function handleDeletePromo(id: string) {
    await fetch(`/api/admin/marketing/promos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadAll();
  }

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-brand-purple" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Overview + Google Ads Offline Conversion Export */}
      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Quotes Turned Into Bookings
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-brand-purple">
                {analytics.summary.conversionRatePct}%
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Total Booked Move Value
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-emerald-600">
                £{analytics.summary.confirmedRevenueGbp.toLocaleString("en-GB")}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Payments &amp; Deposits Received
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-brand-orange">
                £{analytics.summary.depositsCollectedGbp.toLocaleString("en-GB")}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Average Move Size
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-slate-800">
                {analytics.summary.avgVolumeM3} m³
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Messages Sent
              </p>
              <p className="mt-1 font-heading text-2xl font-extrabold text-blue-600">
                {analytics.summary.emailsSentTotal}
              </p>
            </Card>
            <Card className="p-4 flex flex-col justify-between bg-brand-purple text-white border-0">
              <p className="text-[11px] font-bold uppercase text-slate-300">
                Google Ads Booking Report
              </p>
              <a
                href="/api/admin/leads/export-google-ads"
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-orange px-3 py-2 text-xs font-bold text-white hover:bg-brand-orange-hover"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Google Ads Report</span>
              </a>
              <p className="mt-1.5 text-[10px] text-slate-300 leading-tight">
                Upload this file to Google Ads to track which adverts win bookings
              </p>
            </Card>
          </div>

          {/* Pipeline Stages Breakdown (including Price Checked Missed Leads) */}
          <Card className="p-4 sm:p-5 space-y-3">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-purple">
              Pipeline Stages Overview
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {analytics.pipeline.map((row) => {
                const isPriceChecked = row.stage === "PRICE_CHECKED";
                const label =
                  STAGE_LABELS[row.stage as PipelineStatus] || row.stage;
                return (
                  <div
                    key={row.stage}
                    className={`rounded-xl border p-3 ${
                      isPriceChecked && row.count > 0
                        ? "border-amber-300 bg-amber-50/80"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <p
                      className={`text-[11px] font-bold leading-tight ${
                        isPriceChecked && row.count > 0
                          ? "text-amber-900"
                          : "text-slate-600"
                      }`}
                    >
                      {label}
                    </p>
                    <p className="mt-1 font-heading text-xl font-extrabold text-brand-purple">
                      {row.count}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      £{row.totalValueGbp.toLocaleString("en-GB")}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Campaign / Source ROI Table */}
            <Card className="lg:col-span-7 p-5 space-y-4">
              <h2 className="font-heading text-base font-bold text-brand-purple flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-brand-orange" />
                <span>Where Bookings Came From</span>
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                      <th className="py-2 pr-3">Where They Found Us</th>
                      <th className="py-2 px-2">Enquiries</th>
                      <th className="py-2 px-2">Booked</th>
                      <th className="py-2 pl-2 text-right">Booked Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.sourceBreakdown.map((row) => (
                      <tr key={row.source}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-800">
                          {row.source}
                        </td>
                        <td className="py-2.5 px-2">{row.leads}</td>
                        <td className="py-2.5 px-2">{row.booked}</td>
                        <td className="py-2.5 pl-2 text-right font-bold text-emerald-700">
                          £{row.revenueGbp.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Package Tier Mix */}
              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3 text-xs">
                <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold text-slate-800">
                  Standard Removal: {analytics.packageCounts.standard + analytics.packageCounts.plus}
                </span>
                <span className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-1.5 font-semibold text-brand-orange">
                  Full Pack &amp; Move: {analytics.packageCounts.premium}
                </span>
              </div>
            </Card>

            {/* Promo Codes Manager */}
            <Card className="lg:col-span-5 p-5 space-y-4">
              <h2 className="font-heading text-base font-bold text-brand-purple flex items-center gap-2">
                <Tag className="h-4 w-4 text-brand-orange" />
                <span>Discount Codes</span>
              </h2>

              <form onSubmit={handleCreatePromo} className="grid grid-cols-2 gap-2">
                <Input
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="MIDWEEK10"
                  className="uppercase"
                />
                <Select
                  value={newType}
                  onChange={(e) =>
                    setNewType(e.target.value as "PERCENT" | "FIXED")
                  }
                >
                  <option value="PERCENT">% Off</option>
                  <option value="FIXED">£ Off</option>
                </Select>
                <Input
                  type="number"
                  min={1}
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder="Amount"
                />
                <Input
                  type="number"
                  min={0}
                  value={newMinOrder}
                  onChange={(e) => setNewMinOrder(e.target.value)}
                  placeholder="Min £"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingPromo}
                  className="col-span-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{savingPromo ? "Adding…" : "Add Discount Code"}</span>
                </Button>
              </form>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {promos.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No discount codes created yet (e.g. MIDWEEK10, AGENT20).
                  </p>
                ) : (
                  promos.map((promo) => (
                    <div
                      key={promo.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-brand-purple">
                          {promo.code}
                        </span>{" "}
                        <span className="text-slate-600">
                          —{" "}
                          {promo.discountType === "PERCENT"
                            ? `${promo.discountValue}% off`
                            : `£${promo.discountValue} off`}
                          {promo.minOrderGbp > 0
                            ? ` (min £${promo.minOrderGbp})`
                            : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleTogglePromo(promo)}
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            promo.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {promo.isActive ? "ACTIVE" : "PAUSED"}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete promo ${promo.code}`}
                          onClick={() => void handleDeletePromo(promo.id)}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
