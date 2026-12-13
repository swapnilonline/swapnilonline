import type { CategoryScore } from "@/lib/assessment";

/** Score dial. The number and the bars carry the meaning, so colour is never the only signal. */
export function Dial({ value, size = 168 }: { value: number; size?: number }) {
  const r = 70, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 168 168" role="img" aria-label={`${value} out of 100`}>
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--line)" strokeWidth="11" />
      <circle cx="84" cy="84" r={r} fill="none" stroke="var(--teal)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 84 84)" />
      <text x="84" y="90" textAnchor="middle" fontSize="46" fontWeight="700" fill="var(--ink)" fontFamily="var(--font-manrope)" letterSpacing="-2">{value}</text>
      <text x="84" y="113" textAnchor="middle" fontSize="14" fill="var(--ink-soft)">out of 100</text>
    </svg>
  );
}
export function Bars({ items }: { items: CategoryScore[] }) {
  return (
    <dl className="flex flex-col gap-3.5">
      {items.map((c) => (
        <div key={c.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1.5">
          <dt className="text-[15px] text-ink">{c.label}</dt><dd className="text-[15px] tabular-nums">{c.score} of {c.max}</dd>
          <span aria-hidden="true" className="col-span-2 h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-teal" style={{ width: `${(c.score / c.max) * 100}%` }} /></span>
        </div>
      ))}
    </dl>
  );
}
