import type { Metadata } from "next";
import Policy from "@/components/site/Policy";
import { CookieButton } from "@/components/site/Consent";
export const metadata: Metadata = { title: "Cookie Preferences", description: "What this website stores in your browser, why, and how to change your choice.", alternates: { canonical: "/cookies" } };
export default function Page() {
  return <Policy title="Cookie Preferences" updated="14 December 2026" lede="The website works the same whichever choice you make." sections={[
    { t: "Your choice", b: <><p>Visit counting is off until you allow it. You can change your mind at any time.</p><p className="not-prose"><CookieButton className="btn btn-primary" /></p></> },
    { t: "Always stored", b: <><p>These are needed for something you asked the website to do:</p><ul><li>Your cookie choice.</li><li>Assessment answers, kept in your browser until you finish, so that you can leave and come back.</li><li>The page or campaign you arrived from, kept until you close the tab and sent only if you submit a form.</li><li>A sign-in cookie, if you use the client portal.</li></ul></> },
    { t: "Stored only if you allow it", b: <ul><li>A random visitor number and the pages you open, kept in our own database.</li><li>Google Analytics, with advertising features turned off. Google sets its own cookies for this.</li></ul> },
    { t: "Never used", b: <p>We don&rsquo;t use advertising cookies and we don&rsquo;t send your name, email address or phone number to analytics services.</p> },
  ]} />;
}
