"use client";

import { Accordion as A, Slider as S } from "radix-ui";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";

export function Faqs({ items, className }: { items: readonly { q: string; a: string }[]; className?: string }) {
  return (
    <A.Root type="multiple" className={cn("divide-y divide-line border-y border-line", className)}>
      {items.map((f, i) => (
        <A.Item key={f.q} value={String(i)}>
          <A.Header asChild>
            <h3 className="text-[18px] leading-snug tracking-normal">
              <A.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left font-semibold text-ink">
                {f.q}<Plus size={20} aria-hidden="true" className="shrink-0 text-ink-soft transition-transform group-data-[state=open]:rotate-45" />
              </A.Trigger>
            </h3>
          </A.Header>
          {/* Kept in the page when closed, so search engines and find-in-page can read it. */}
          <A.Content forceMount className="measure pb-6 data-[state=closed]:hidden">{f.a}</A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}

export function Slider({ label, "aria-valuetext": text, ...p }: { label: string } & React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root className="relative flex h-7 w-full touch-none select-none items-center" {...p}>
      <S.Track className="relative h-1.5 grow rounded-full bg-line"><S.Range className="absolute h-full rounded-full bg-accent" /></S.Track>
      <S.Thumb aria-valuetext={text} aria-label={label} className="block size-6 cursor-grab rounded-full border-2 border-accent bg-surface shadow active:cursor-grabbing" />
    </S.Root>
  );
}
