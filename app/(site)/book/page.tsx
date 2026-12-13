import type { Metadata } from "next";
import Image from "next/image";
import BookingForm, { type Kind } from "@/components/tools/BookingForm";
import WhatsAppLink from "@/components/site/WhatsAppLink";
import { PageHead } from "@/components/site/blocks";
import { canTakePayment } from "@/server/booking";
import { dbEnabled } from "@/server/db";
import { getSetting } from "@/server/settings";
import { getPackages } from "@/server/content";

export const metadata: Metadata = { title: "Book a Consultation", description: "A free 20-minute discovery call, a 60-minute paid strategy consultation, or a corporate consultation with Swapnil Shiwalay. Choose a time online.", alternates: { canonical: "/book" } };
export default async function Page({ searchParams }: PageProps<"/book">) {
  const q = await searchParams, [b, packages] = await Promise.all([getSetting("booking"), getPackages()]);
  const type = (["discovery", "strategy", "corporate"].includes(String(q.type)) ? q.type : "discovery") as Kind, plan = packages.find((p) => p.slug === q.plan);
  return (
    <>
      <PageHead crumbs={[["Book a consultation"]]} title="Let's talk about your business." lede={plan ? `You're asking about the ${plan.name} plan. Start with a short call so we can check that it fits.` : "Start with a short, free call. If there's a better first step than working with us, you'll hear that too."} />
      <div className="wrap grid gap-16 pb-28 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20">
        <BookingForm initial={type} plan={plan?.slug} fee={b.strategy_fee} minutes={{ discovery: b.discovery_minutes, strategy: b.strategy_minutes }} payable={canTakePayment() || b.strategy_fee === 0} slotsOn={dbEnabled()} />
        <aside className="flex flex-col gap-7 lg:border-l lg:border-line lg:pl-8">
          <Image src="/swapnil-portrait.jpg" alt="Swapnil Shiwalay" width={300} height={270} className="w-full max-w-[300px] rounded-lg object-cover" />
          <div><h2 className="text-[19px]">What happens on the call</h2><ol className="mt-3 flex list-decimal flex-col gap-2 pl-5"><li>You describe the business and what isn&rsquo;t working.</li><li>Swapnil asks questions and looks at what you have today.</li><li>You agree on the most useful next step, even if that step is something you can do without us.</li></ol></div>
          <div><h2 className="text-[19px]">Prefer to write?</h2><p className="mt-2"><a className="tlink" href="mailto:contact@swapnilonline.com">contact@swapnilonline.com</a><br /><WhatsAppLink place="book" className="tlink">Message on WhatsApp</WhatsAppLink></p></div>
        </aside>
      </div>
    </>
  );
}
