"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type T = { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };

/** Cloudflare Turnstile. Renders nothing until a site key is set, and the server only asks for it when its secret is set. */
export default function Captcha() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = (window as unknown as { turnstile?: T }).turnstile;
    if (!ready || !KEY || !ref.current || !t) return;
    const id = t.render(ref.current, { sitekey: KEY, size: "flexible", "response-field-name": "captcha" });
    return () => t.remove(id);
  }, [ready]);
  if (!KEY) return null;
  return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setReady(true)} /><div ref={ref} /></>;
}
