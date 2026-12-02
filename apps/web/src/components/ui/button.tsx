import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
  secondary: "border border-input/60 bg-card text-foreground shadow-xs hover:bg-muted",
  ghost: "text-foreground hover:bg-muted",
  danger: "border border-danger text-danger hover:bg-danger-muted",
};
const sizes: Record<Size, string> = {
  // Compact with a mouse; at least 40-44px tall under a finger (pointer-coarse).
  sm: "h-8 gap-1.5 px-2.5 text-[0.8125rem] pointer-coarse:h-10 pointer-coarse:px-3",
  md: "h-9 px-3.5 text-sm pointer-coarse:h-11 pointer-coarse:px-4",
  lg: "h-11 px-5 text-[0.9375rem] pointer-coarse:h-12",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-[background-color,border-color,transform] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
    variants[variant],
    sizes[size],
    className,
  );
}

/** A square, icon-only control for toolbars. Always give it an `aria-label`. */
export const iconButtonClasses =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-10";

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}
