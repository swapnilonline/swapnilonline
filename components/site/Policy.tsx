import { PageHead } from "./blocks";

/** Shared layout for policies: numbered sections and a contents list. */
export default function Policy({ title, updated, lede, sections, children }: { title: string; updated: string; lede: string; sections: { t: string; b: React.ReactNode }[]; children?: React.ReactNode }) {
  const id = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <><PageHead crumbs={[[title]]} title={title} lede={lede}><p className="text-[15px] text-ink-soft">Updated {updated}</p></PageHead>
      <div className="wrap grid gap-12 border-t border-line pb-28 pt-12 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="On this page" className="max-lg:hidden lg:sticky lg:top-28 lg:self-start"><ul className="flex flex-col gap-2 text-[15px]">{sections.map((s) => <li key={s.t}><a className="text-body no-underline hover:underline" href={`#${id(s.t)}`}>{s.t}</a></li>)}</ul></nav>
        <div className="prose">{sections.map((s) => <section key={s.t}><h2 id={id(s.t)} className="scroll-mt-28">{s.t}</h2>{s.b}</section>)}{children}</div>
      </div></>
  );
}
