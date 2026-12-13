import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import Consent from "@/components/site/Consent";
import Assistant from "@/components/site/Assistant";
import SiteJsonLd from "@/components/SiteJsonLd";
import { getSetting } from "@/server/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const a = await getSetting("assistant");
  return (
    <>
      <SiteJsonLd />
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      {a.enabled && <Assistant greeting={a.greeting} />}
      <Consent />
    </>
  );
}
