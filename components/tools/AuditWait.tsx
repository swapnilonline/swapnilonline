"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

/** Asks every few seconds whether the audit has finished, then reloads the server page with the result. */
export default function AuditWait({ token }: { token: string }) {
  const router = useRouter(), [slow, setSlow] = useState(false);
  useEffect(() => {
    const began = Date.now();
    const t = setInterval(async () => {
      const d = await fetch(`/api/audit/${token}`).then((r) => r.json()).catch(() => null);
      if (d?.ok && d.status !== "running") { clearInterval(t); router.refresh(); }
      if (Date.now() - began > 45_000) setSlow(true);
      if (Date.now() - began > 150_000) clearInterval(t);
    }, 2500);
    return () => clearInterval(t);
  }, [token, router]);
  return <div role="status" className="flex items-start gap-4"><Loader2 size={26} aria-hidden="true" className="mt-1 shrink-0 animate-spin text-accent" /><div><p className="text-[19px] text-ink">Reading the page and running the speed test. This usually takes 20 to 40 seconds.</p>{slow && <p className="mt-2">This one is taking longer than usual. You can leave this page open, or bookmark it and come back.</p>}</div></div>;
}
