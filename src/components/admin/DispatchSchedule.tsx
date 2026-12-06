"use client";

import { useMemo, useState } from "react";
import { Calendar, CheckSquare, Printer, Truck, UserCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";
import { openDriverJobSheetPrint } from "@/components/admin/printDocuments";
import {
  formatPackageLabel,
  formatPaymentBadge,
  getLeadDisplayValueGbp,
  getVanCapacityStatus,
  parseChecklist,
  type QuoteLeadRecord,
} from "@/components/admin/types";

interface DispatchScheduleProps {
  quotes: QuoteLeadRecord[];
  defaultChecklistLabels: string[];
  onOpenLead: (id: string) => void;
}

export function DispatchSchedule({
  quotes,
  defaultChecklistLabels,
  onOpenLead,
}: DispatchScheduleProps) {
  const [scope, setScope] = useState<"BOOKED_ONLY" | "ALL_ACTIVE">("BOOKED_ONLY");

  const scheduledGroups = useMemo(() => {
    const eligible = quotes
      .filter((q) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(q.moveDate)) return false;
        if (q.status === "LOST") return false;
        if (scope === "BOOKED_ONLY") {
          return q.status === "BOOKED" || q.status === "COMPLETED";
        }
        return true;
      })
      .sort((a, b) => a.moveDate.localeCompare(b.moveDate));

    const map = new Map<string, QuoteLeadRecord[]>();
    for (const q of eligible) {
      const list = map.get(q.moveDate) || [];
      list.push(q);
      map.set(q.moveDate, list);
    }

    return Array.from(map.entries()).map(([dateIso, jobs]) => {
      const parsed = new Date(`${dateIso}T00:00:00Z`);
      const dayNum = parsed.getUTCDay();
      const isWeekendOrFri = dayNum === 5 || dayNum === 6;
      const formatted = parsed.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
      const revenue = jobs.reduce(
        (acc, j) => acc + (getLeadDisplayValueGbp(j) ?? 0),
        0
      );
      return { dateIso, formatted, isWeekendOrFri, revenue, jobs };
    });
  }, [quotes, scope]);

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-brand-orange" />
          <div>
            <h2 className="font-heading text-base font-bold text-brand-purple">
              Move Calendar &amp; Driver Schedule
            </h2>
            <p className="text-xs text-slate-500">
              See which dates have moves booked, assign drivers, and print Driver Job Sheets
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setScope("BOOKED_ONLY")}
            className={`rounded-md px-3 py-1.5 font-semibold ${
              scope === "BOOKED_ONLY"
                ? "bg-white text-brand-purple shadow-xs"
                : "text-slate-600"
            }`}
          >
            Booked Moves
          </button>
          <button
            type="button"
            onClick={() => setScope("ALL_ACTIVE")}
            className={`rounded-md px-3 py-1.5 font-semibold ${
              scope === "ALL_ACTIVE"
                ? "bg-white text-brand-purple shadow-xs"
                : "text-slate-600"
            }`}
          >
            All Active Quotes
          </button>
        </div>
      </Card>

      {scheduledGroups.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          No dated moves scheduled under this filter yet.
        </Card>
      ) : (
        <div className="space-y-4">
          {scheduledGroups.map((group) => (
            <Card key={group.dateIso} className="overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-heading text-sm font-bold text-brand-purple">
                    {group.formatted}
                  </span>
                  <Badge variant={group.jobs.length > 1 ? "orange" : "purple"}>
                    {group.jobs.length} {group.jobs.length === 1 ? "Move" : "Moves"}
                  </Badge>
                  {group.isWeekendOrFri && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Busy Day
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-emerald-700">
                  Day Total: £{group.revenue.toFixed(2)}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {group.jobs.map((job) => {
                  const payBadge = formatPaymentBadge(job.paymentStatus);
                  const checklist = parseChecklist(
                    job.checklistJson,
                    defaultChecklistLabels
                  );
                  const doneCount = checklist.filter((c) => c.done).length;
                  const vanStatus = getVanCapacityStatus(
                    job.moveType,
                    job.inventoryVolumeM3,
                    job.vanSize
                  );

                  return (
                    <div
                      key={job.id}
                      className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs hover:bg-slate-50/70"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-brand-purple">
                            {job.referenceCode}
                          </span>
                          <span className="font-bold text-slate-900 text-sm">
                            {job.fullName}
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {job.preferredTime}
                          </span>
                          <Badge variant={payBadge.variant}>{payBadge.label}</Badge>
                          {vanStatus.isOverloaded && (
                            <span className="rounded bg-red-100 border border-red-200 px-2 py-0.5 text-[10px] font-bold text-red-700">
                              OVERLOADED (+{vanStatus.overByM3} m³ — Needs{" "}
                              {vanStatus.recommendedLutonVans} Lutons)
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600">
                          <strong>Route:</strong> {job.fromPostcode} → {job.toPostcode} •{" "}
                          {formatPackageLabel(job.packageTier)} •{" "}
                          {job.vehicleLabel || job.vanSize} ({job.inventoryVolumeM3 ?? 0} m³)
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                            job.assignedDriver
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{job.assignedDriver || "No Driver Assigned Yet"}</span>
                        </span>

                        {job.assignedVan && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <Truck className="h-3.5 w-3.5" />
                            <span>{job.assignedVan}</span>
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                          <CheckSquare className="h-3.5 w-3.5 text-brand-orange" />
                          <span>
                            Checklist {doneCount}/{checklist.length}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            openDriverJobSheetPrint(job, defaultChecklistLabels)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Printer className="h-3.5 w-3.5 text-brand-purple" />
                          <span>Driver Job Sheet</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenLead(job.id)}
                          className="rounded-lg bg-brand-purple px-3 py-1.5 font-bold text-white hover:bg-brand-orange"
                        >
                          Open Job
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
