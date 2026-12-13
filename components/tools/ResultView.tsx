import type { Result } from "@/lib/assessment";
import { Bars, Dial } from "@/components/site/Score";

const EFFORT = { low: "Low effort", medium: "Medium effort", high: "Larger project" }, IMPACT = { high: "High likely effect", medium: "Medium likely effect", low: "Smaller effect" };
/** Used on the saved result page and, without a database, straight after the last question. */
export default function ResultView({ result: r, name, intro, visible = 5 }: { result: Result; name?: string; intro?: string; visible?: number }) {
  return (
    <>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          <h1 className="display-lg max-w-[18ch]">{r.band}</h1>
          <div className="mt-8 flex flex-wrap items-center gap-8"><Dial value={r.total} /><p className="max-w-[34ch] flex-1 basis-60 text-[18px] text-ink">{name ? `${name} scored ${r.total} out of 100. ` : ""}{r.summary}</p></div>
          {intro && <p className="mt-6 max-w-[56ch]">{intro}</p>}
        </div>
        <div><h2 className="mb-5 text-[20px]">Where the points went</h2><Bars items={r.categories} /><p className="mt-5 max-w-[58ch] text-[14.5px] text-ink-soft">Every answer has a fixed number of points and these add up to 100. It is a planning aid based on what you told us. It isn&rsquo;t a scientific study or an industry benchmark.</p></div>
      </div>
      {r.opportunities.length > 0 && <section className="mt-16"><h2 className="display-md">{visible < r.opportunities.length ? `Your first ${visible === 2 ? "two" : visible} priorities` : "Your priorities, in order"}</h2>
        <ol className="mt-6 divide-y divide-line border-y border-line">{r.opportunities.slice(0, visible).map((o, i) => <li key={o.title} className="grid gap-3 py-7 md:grid-cols-[44px_1fr_220px] md:gap-6"><span className="font-display text-[22px] font-bold text-accent-text">{i + 1}</span><div><h3 className="text-[20px]">{o.title}</h3><p className="mt-1.5">{o.why}</p><p className="mt-3 text-ink"><strong>Do this: </strong>{o.action}</p></div><p className="text-[15px] text-ink-soft">{IMPACT[o.impact]}<br />{EFFORT[o.effort]}</p></li>)}</ol>
      </section>}
    </>
  );
}
