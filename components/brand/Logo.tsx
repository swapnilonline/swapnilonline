import { cn } from "@/lib/cn";
import { LOGO_BOX, LOGO_DOT, LOGO_RING, LOGO_WORD } from "@/lib/logo";

/** Set the height with a class such as `h-7`. The colours follow light and dark sections through the tokens in globals.css. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_BOX} role="img" aria-label="SwapnilOnline" className={cn("block h-7 w-auto", className)}>
      <path fill="var(--logo-word)" fillRule="evenodd" d={LOGO_WORD} />
      <path fill="var(--logo-ring)" fillRule="evenodd" d={LOGO_RING} />
      <path fill="var(--logo-dot)" d={LOGO_DOT} />
    </svg>
  );
}
