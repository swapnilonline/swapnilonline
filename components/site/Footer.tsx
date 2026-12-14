import { Logo } from "@/components/brand/Logo";
import Link from "next/link";
import { INDUSTRY_NAV, SOLUTIONS_NAV, TOOLS_NAV } from "@/lib/nav";
import { getSetting } from "@/server/settings";
import NewsletterForm from "./NewsletterForm";
import { CookieButton } from "./Consent";
import WhatsAppLink from "./WhatsAppLink";

const link = "text-[15px] text-body no-underline hover:text-ink hover:underline underline-offset-4";
const Col = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="min-w-0"><h2 className="mb-3 text-[15px] font-semibold tracking-normal">{title}</h2><ul className="flex flex-col gap-2.5">{children}</ul></div>;
const L = ({ href, children }: { href: string; children: React.ReactNode }) => <li><Link href={href} className={link}>{children}</Link></li>;

export default async function Footer() {
  const s = await getSetting("site");
  const social = [["LinkedIn", s.linkedin], ["YouTube", s.youtube], ["Instagram", s.instagram], ["Trustpilot", s.trustpilot]].filter(([, u]) => /^https:\/\//.test(u));
  return (
    <footer className="on-dark mt-auto">
      <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.25fr_2fr]">
        <div className="flex max-w-md flex-col gap-5">
          <div><Logo className="h-8" /><p className="mt-4 text-[15px]"><span className="font-semibold text-ink">Swapnil Shiwalay</span><br />{s.hero_intro}</p></div>
          <p className="serif-note text-[25px] text-ink">Clarity before investment. Strategy before execution.</p>
          <NewsletterForm />
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
          <Col title="Solutions">{SOLUTIONS_NAV.flatMap((g) => [...g.items] as { href: string; label: string }[]).filter((i) => i.href !== "/challenges").map((i) => <L key={i.href} href={i.href}>{i.label}</L>)}<L href="/pricing">Pricing</L></Col>
          <Col title="Industries">{INDUSTRY_NAV.map((i) => <L key={i.href} href={i.href}>{i.label}</L>)}<L href="/industries">All industries</L><L href="/challenges">Business challenges</L></Col>
          <Col title="Resources">{TOOLS_NAV.map((i) => <L key={i.href} href={i.href}>{i.label}</L>)}<L href="/insights">Insights</L><L href="/resources">Guides and checklists</L><L href="/blog">Solopreneur blog</L></Col>
          <Col title="Contact">
            <li><a className={link} href={`mailto:${s.contact_email}`}>{s.contact_email.split("@")[0]}<wbr />@{s.contact_email.split("@")[1]}</a></li>
            <li><a className={link} href={`tel:${s.contact_phone.replace(/\s/g, "")}`}>{s.contact_phone}</a></li>
            <li><WhatsAppLink place="footer" className={link}>WhatsApp</WhatsAppLink></li>
            <li className="text-[15px]">{s.address}</li>
            <L href="/about">About Swapnil</L><L href="/contact">Contact form</L><L href="/login">Client login</L>
            {social.map(([n, u]) => <li key={n}><a className={link} href={u} target="_blank" rel="noreferrer">{n}</a></li>)}
          </Col>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-[14px]">
          <p>© {new Date().getFullYear()} {s.company_legal}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2"><L href="/privacy">Privacy</L><L href="/terms">Terms</L><L href="/refunds">Refunds</L><li><CookieButton className={link} /></li></ul>
        </div>
      </div>
    </footer>
  );
}
