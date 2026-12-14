import { site } from "@/lib/site";
import { getSetting } from "@/server/settings";

export const PERSON_ID = `${site.url}/about#person`;
export const ORG_ID = `${site.url}/#organization`;
export const JsonLd = ({ data }: { data: object | object[] }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
export const breadcrumbs = (items: [string, string][]) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site.url}${path}` })) });

/** Who is speaking and who they work for. Only facts shown on the site, and no self-awarded star rating. */
export default async function SiteJsonLd() {
  const s = await getSetting("site");
  const sameAs = [s.linkedin, s.youtube, s.instagram, s.trustpilot].filter((u) => /^https:/.test(u));
  return <JsonLd data={[
    { "@context": "https://schema.org", "@type": "Person", "@id": PERSON_ID, name: site.name, url: `${site.url}/about`, image: `${site.url}/swapnil-portrait.jpg`, jobTitle: s.hero_intro, worksFor: { "@id": ORG_ID }, sameAs, address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
      knowsAbout: ["Digital business strategy", "Digital transformation for SMEs", "B2B lead generation", "Website conversion", "Marketing automation", "AI sales automation", "CRM implementation", "Marketing analytics"] },
    { "@context": "https://schema.org", "@type": "Organization", "@id": ORG_ID, name: s.company_legal, alternateName: "SwapnilOnline", url: site.url, logo: `${site.url}/logo.png`, founder: { "@id": PERSON_ID }, email: s.contact_email, telephone: s.contact_phone, address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressRegion: "Maharashtra", addressCountry: "IN" }, contactPoint: { "@type": "ContactPoint", contactType: "sales", email: s.contact_email, telephone: s.contact_phone, areaServed: "IN", availableLanguage: ["en", "hi"] } },
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, alternateName: "SwapnilOnline", inLanguage: "en-IN", publisher: { "@id": ORG_ID } },
  ]} />;
}
