import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  variant = "light",
  size = "md",
  showTagline = true,
  subtitle,
  className,
}: BrandLogoProps) {
  const emblemSrc =
    variant === "dark"
      ? "/brand/emblem-dark.png"
      : "/brand/emblem-light.png";

  const emblemHeight =
    size === "lg"
      ? "h-11 sm:h-12"
      : size === "sm"
      ? "h-7"
      : "h-8 sm:h-10";

  const titleSize =
    size === "lg"
      ? "text-[22px] sm:text-2xl"
      : size === "sm"
      ? "text-[17px]"
      : "text-lg sm:text-[22px]";

  const taglineText = subtitle ?? BRAND.tagline;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 sm:gap-2.5 select-none min-w-0 max-w-full",
        className
      )}
    >
      <img
        src={emblemSrc}
        alt=""
        aria-hidden="true"
        className={cn(emblemHeight, "w-auto shrink-0 object-contain")}
      />
      <span className="flex flex-col leading-none min-w-0">
        <span
          className={cn(
            "font-heading font-extrabold tracking-tight truncate",
            titleSize
          )}
        >
          <span
            className={
              variant === "dark" ? "text-white" : "text-brand-purple"
            }
          >
            Vecto
          </span>
          <span className="text-brand-orange">removals</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              size === "sm"
                ? "mt-0.5 text-[8.5px] font-semibold uppercase tracking-[0.12em] truncate"
                : "mt-1 text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.08em] sm:tracking-[0.12em]",
              variant === "dark" ? "text-slate-300" : "text-slate-500"
            )}
          >
            {taglineText}
          </span>
        )}
      </span>
    </span>
  );
}
