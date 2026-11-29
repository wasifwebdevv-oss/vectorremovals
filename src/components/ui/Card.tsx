import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200 bg-white shadow-card",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  variant = "orange",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "orange" | "purple" | "green" | "slate";
}) {
  const variants = {
    orange: "bg-brand-orange text-white",
    purple: "bg-brand-purple text-white",
    green: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    slate: "bg-slate-100 text-slate-700 border border-slate-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
