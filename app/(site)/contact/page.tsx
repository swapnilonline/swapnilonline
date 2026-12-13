import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/tools/ContactForm";
import WhatsAppLink from "@/components/site/WhatsAppLink";
import { PageHead } from "@/components/site/blocks";
import { getSetting } from "@/server/settings";
export const metadata: Metadata = { title: "Contact", description: "Write to Swapnil Shiwalay and Shiwalay Digital Pvt. Ltd. in Mumbai by form, email, phone or WhatsApp.", alternates: { canonical: "/contact" } };
export const revalidate = 300;
export default async function Page() {
  const s = await getSetting("site");
  return (
    <><PageHead crumbs={[["Contact"]]} title="Tell me what's on your mind." lede="A few lines about the business and the problem are enough to start." />
      <div className="wrap grid gap-16 pb-28 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20"><ContactForm />
        <aside className="flex flex-col gap-7 lg:border-l lg:border-line lg:pl-8">
          <div><h2 className="text-[19px]">Other ways to reach us</h2><dl className="mt-3 flex flex-col gap-3">{[["Email", <a key="e" className="tlink" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>], ["Phone", <a key="p" className="tlink" href={`tel:${s.contact_phone.replace(/\s/g, "")}`}>{s.contact_phone}</a>], ["WhatsApp", <WhatsAppLink key="w" place="contact" className="tlink">Send a message</WhatsAppLink>]].map(([k, v]) => <div key={k as string}><dt className="text-[14.5px] text-ink-soft">{k}</dt><dd>{v}</dd></div>)}</dl></div>
          <div><h2 className="text-[19px]">{s.company_legal}</h2><p className="mt-2">{s.address}</p></div>
          <div><h2 className="text-[19px]">Already a client?</h2><p className="mt-2">Please open a ticket in the <Link className="tlink" href="/login">client portal</Link>, so the whole team can see it.</p></div>
        </aside></div></>
  );
}
