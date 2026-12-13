import type { Metadata } from "next";
import Policy from "@/components/site/Policy";
import { getSetting } from "@/server/settings";
export const metadata: Metadata = { title: "Terms of Service", description: "The terms for using swapnilonline.com, its free tools and consultations, and how paid work is agreed.", alternates: { canonical: "/terms" } };
export default async function Page() {
  const s = await getSetting("site");
  return <Policy title="Terms of Service" updated="14 December 2026" lede={`This website is run by ${s.company_legal}, ${s.address}. These terms cover the website, the free tools and consultations. Paid projects have their own signed agreement.`} sections={[
    { t: "Free tools and reports", b: <><p>The assessments, calculator and website audit are planning aids. They use the information you enter and checks that software can make. Scores are our own method. They aren&rsquo;t certifications, valuations or predictions, and you shouldn&rsquo;t rely on them alone for a major decision.</p><p>Only run an audit on a website you own or are allowed to check.</p></> },
    { t: "Consultations", b: <><p>Discovery calls are free. A paid consultation is confirmed when payment is received. You can move or cancel a meeting from the link in your confirmation email.</p><p>Refunds for paid consultations are agreed individually. Write to {s.contact_email} and we&rsquo;ll reply.</p></> },
    { t: "Paid work", b: <><p>Prices on this website are starting prices and an invitation to talk. They aren&rsquo;t an offer that can be accepted online. A project begins only after a written proposal has been accepted and an agreement signed. If the agreement and this page differ, the agreement applies.</p><p>GST, advertising budgets, third-party software, API charges and extensive custom development are charged in addition unless the proposal says otherwise.</p></> },
    { t: "Results", b: <p>We don&rsquo;t guarantee revenue, rankings, enquiries or any other commercial result. They depend on your market, prices, product and team as well as on our work.</p> },
    { t: "Client portal", b: <p>Keep your sign-in details private and tell us if you think someone else has used them. Upload only files you have the right to share. Don&rsquo;t send passwords for other services through the portal. Use the invitation method we describe there.</p> },
    { t: "The AI assistant", b: <p>The assistant on this website is software and can make mistakes. Nothing it says is a quotation, a discount or a commitment by the company.</p> },
    { t: "Content", b: <p>Articles, templates and designs on this website belong to {s.company_legal} unless stated otherwise. You may use the downloadable templates inside your own business.</p> },
    { t: "Responsibility", b: <p>We take care with this website but can&rsquo;t promise that it will always be available or free of errors. Nothing here limits rights that the law doesn&rsquo;t allow to be limited.</p> },
    { t: "Law", b: <p>Indian law applies to these terms, and the courts in Mumbai have jurisdiction.</p> },
  ]} />;
}
