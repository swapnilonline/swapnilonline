import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { dateIST, inr } from "@/lib/format";
import type { Package } from "@/content/platform/packages";
import type { ArticleRow, Milestone, Testimonial } from "@/server/content";

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[14.5px] text-ink-soft"><ol className="flex flex-wrap gap-x-2">
      {[["Home", "/"] as [string, string], ...items].map(([l, h], i, a) => <li key={l} className="flex gap-2">{i > 0 && <span aria-hidden="true">/</span>}{h && i < a.length - 1 ? <Link href={h} className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">{l}</Link> : <span aria-current="page">{l}</span>}</li>)}
    </ol></nav>
  );
}

export function PageHead({ crumbs, title, lede, children, className }: { crumbs: [string, string?][]; title: string; lede?: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("wrap pb-12 pt-8 sm:pb-16", className)}>
      <Crumbs items={crumbs} />
      <h1 className="display-lg mt-8 max-w-[20ch] sm:mt-12">{title}</h1>
      {lede && <p className="lede mt-5 max-w-[60ch]">{lede}</p>}
      {children && <div className="mt-8">{children}</div>}
    </div>
  );
}

export function Pricing({ packages }: { packages: Package[] }) {
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-3">
      {packages.map((p) => (
        <article key={p.slug} className={cn("relative flex flex-col rounded-lg border bg-surface p-7", p.highlight ? "border-accent" : "border-line")}>
          {p.highlight && <p className="-mx-7 -mt-7 mb-6 rounded-t-[7px] bg-accent px-7 py-2 text-[14px] font-semibold text-white">{p.highlight}</p>}
          <h3 className="text-[22px]">{p.name}</h3>
          <p className="mt-1.5 min-h-12 text-[15.5px]">{p.tagline}</p>
          <p className="mt-5 text-ink"><span className="text-[14.5px] text-ink-soft">Starts at </span><span className="block font-display text-[36px] font-bold leading-tight tracking-[-0.03em]">{inr(p.price)}</span><span className="text-[15px] text-ink-soft">a month{p.setup_fee > 0 && `, plus ${inr(p.setup_fee)} setup`}</span></p>
          <ul className="mt-6 flex flex-1 flex-col gap-2.5 border-t border-line pt-6 text-[15.5px]">
            {p.includes.map((x) => <li key={x} className={cn("flex gap-2.5", /^Everything in/.test(x) && "font-semibold text-ink")}><Check size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-teal" />{x}</li>)}
          </ul>
          <Link href={`/book?type=discovery&plan=${p.slug}`} className={cn("btn mt-7", p.highlight ? "btn-primary" : "btn-ghost")}>Discuss {p.name}</Link>
        </article>
      ))}
    </div>
  );
}

export function Quotes({ items }: { items: Testimonial[] }) {
  return (
    <ul className="grid gap-x-12 gap-y-12 md:grid-cols-3">
      {items.map((t) => (
        <li key={t.author + t.body.slice(0, 20)}><figure className="flex h-full flex-col gap-5">
          <blockquote className="serif-note text-[24px] text-ink">&ldquo;{t.body}&rdquo;</blockquote>
          <figcaption className="mt-auto text-[15px]"><span className="font-semibold text-ink">{t.author}</span>{[t.role, t.company].filter(Boolean).length > 0 && <span className="block text-ink-soft">{[t.company, t.role].filter(Boolean).join(", ")}</span>}
            {t.source_url && <a href={t.source_url} target="_blank" rel="noreferrer" className="tlink mt-1 inline-block">Read it on {t.source}</a>}</figcaption>
        </figure></li>
      ))}
    </ul>
  );
}

export function ArticleCard({ a, large }: { a: ArticleRow; large?: boolean }) {
  return (
    <article className="group relative flex flex-col border-t-2 border-ink pt-5">
      <p className="text-[14.5px] text-ink-soft">{a.category_name}</p>
      <h3 className={cn("mt-2", large ? "display-md" : "text-[21px] leading-snug")}><Link href={`/insights/${a.slug}`} className="text-ink no-underline after:absolute after:inset-0 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{a.title}</Link></h3>
      <p className={cn("mt-3", large ? "max-w-[52ch]" : "text-[16px]")}>{a.description}</p>
      <p className="mt-4 text-[14.5px] text-ink-soft">{dateIST(a.published_on, { day: "numeric", month: "long", year: "numeric" })}</p>
    </article>
  );
}

export function Timeline({ items }: { items: Milestone[] }) {
  return (
    <ol className="relative flex flex-col gap-9 border-l border-line-strong/60 pl-7">
      {items.map((m) => (
        <li key={m.title} className="relative"><span aria-hidden="true" className="absolute -left-[34px] top-2.5 size-3 rounded-full border-2 border-gold bg-ground" />
          <p className="serif-note text-[27px] text-gold-ink">{m.year_label}</p><h3 className="mt-1 text-[19px]">{m.title}</h3><p className="mt-1.5 max-w-[52ch]">{m.body}</p></li>
      ))}
    </ol>
  );
}

export function Closing({ title = "Let's Find Your Next Growth Opportunity.", body = "Tell me about your business, your current challenges and where you want to be in the next twelve months.", primary = { href: "/book", label: "Book a Consultation" }, secondary = { href: "/website-audit", label: "Get a Free Digital Audit" } }: { title?: string; body?: string; primary?: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  return (
    <section className="border-t border-line bg-surface"><div className="wrap section grid items-end gap-10 lg:grid-cols-[1.5fr_1fr]">
      <div><h2 className="display-lg max-w-[16ch]">{title}</h2><p className="lede mt-5 max-w-[52ch]">{body}</p></div>
      <p className="flex flex-wrap gap-3 lg:justify-end"><Link href={primary.href} className="btn btn-primary">{primary.label} <ArrowRight size={17} aria-hidden="true" /></Link><Link href={secondary.href} className="btn btn-ghost">{secondary.label}</Link></p>
    </div></section>
  );
}

export function AuthorCard() {
  return (
    <aside className="flex items-start gap-5 rounded-lg border border-line bg-surface p-6">
      <Image src="/swapnil-portrait.jpg" alt="Swapnil Shiwalay" width={88} height={88} className="size-[76px] shrink-0 rounded-md object-cover object-top" />
      <div><p className="font-display text-[18px] font-bold text-ink">Swapnil Shiwalay</p><p className="mt-1 text-[15.5px]">Digital Business Strategist and AI Growth Consultant, and founder of Shiwalay Digital in Mumbai. Working on the web since 2002.</p><Link href="/about" className="tlink mt-2 inline-block text-[15px]">More about Swapnil</Link></div>
    </aside>
  );
}
