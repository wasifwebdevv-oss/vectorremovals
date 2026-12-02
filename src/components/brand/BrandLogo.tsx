import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({
  variant = "light",
  size = "md",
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
      ? "h-8"
      : "h-8 sm:h-10";

  const titleSize =
    size === "lg"
      ? "text-[22px] sm:text-2xl"
      : size === "sm"
      ? "text-lg"
      : "text-lg sm:text-[22px]";

  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5 select-none min-w-0", className)}>
      <img
        src={emblemSrc}
        alt=""
        aria-hidden="true"
        className={cn(emblemHeight, "w-auto shrink-0 object-contain")}
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading font-extrabold tracking-tight",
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
        <span
          className={cn(
            "mt-1 text-[8px] sm:text-[9.5px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.16em]",
            variant === "dark" ? "text-slate-300" : "text-slate-500"
          )}
        >
          {BRAND.tagline}
        </span>
      </span>
    </span>
  );
}
