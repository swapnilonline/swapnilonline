"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { captureTouch, getConsent, setConsent, track } from "@/lib/client/track";
import { Button } from "@/components/ui/button";

const GA = process.env.NEXT_PUBLIC_GA_ID, GTM = process.env.NEXT_PUBLIC_GTM_ID;

/** Asks once, quietly, at the bottom of the page. Google's scripts aren't requested at all until someone agrees. */
export default function Consent() {
  const path = usePathname();
  const [choice, setChoice] = useState<boolean | null | undefined>(undefined);
  const [edit, setEdit] = useState(false);

  useEffect(() => {
    captureTouch();
    const sync = () => setChoice(getConsent()?.analytics ?? null);
    const open = () => setEdit(true);
    sync();
    window.addEventListener("so-consent", sync); window.addEventListener("so-consent-edit", open);
    return () => { window.removeEventListener("so-consent", sync); window.removeEventListener("so-consent-edit", open); };
  }, []);
  useEffect(() => { if (choice) track("page_view"); }, [path, choice]);

  const decide = (v: boolean) => { setConsent(v); setEdit(false); };
  return (
    <>
      {choice && GTM && <Script id="gtm" strategy="lazyOnload">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':Date.now(),event:'gtm.js'});var j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;d.head.appendChild(j)})(window,document,'script','dataLayer','${GTM}')`}</Script>}
      {choice && GA && !GTM && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="lazyOnload" /><Script id="ga4" strategy="lazyOnload">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${GA}',{allow_google_signals:false,allow_ad_personalization_signals:false});`}</Script></>}
      {(choice === null || edit) && (
        <section data-consent-bar aria-label="Cookie preferences" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface shadow-[0_-8px_30px_rgb(11_22_40/0.08)]">
          <div className="wrap flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <p className="text-[14.5px] leading-snug text-body">May we count visits to see which pages help? No advertising cookies. The site works the same either way. <Link href="/cookies" className="tlink">Details</Link></p>
            <div className="flex shrink-0 gap-2"><Button variant="outline" onClick={() => decide(false)}>No, thanks</Button><Button variant="outline" onClick={() => decide(true)}>Allow</Button></div>
          </div>
        </section>
      )}
    </>
  );
}
export const CookieButton = ({ className }: { className?: string }) => <button type="button" className={`${className} cursor-pointer`} onClick={() => window.dispatchEvent(new Event("so-consent-edit"))}>Cookie preferences</button>;
