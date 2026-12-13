import { cn } from "@/lib/cn";

const TONES = {
  neutral: "bg-surface-2 text-body", blue: "bg-accent-soft text-accent-text", teal: "bg-teal-soft text-teal-text", gold: "bg-gold-soft text-gold-ink", red: "bg-danger-soft text-danger", amber: "bg-warn-soft text-warn",
};
export type Tone = keyof typeof TONES;
export function Badge({ tone = "neutral", className, ...p }: { tone?: Tone } & React.ComponentProps<"span">) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[13px] font-medium", TONES[tone], className)} {...p} />;
}
