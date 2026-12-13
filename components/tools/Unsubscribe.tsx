"use client";
import { useState } from "react";
export default function Unsubscribe({ l, s }: { l: string; s: string }) {
  const [st, set] = useState<"" | "busy" | "done" | "bad">("");
  if (st === "done") return <p role="status" className="lede">Done. You won&rsquo;t receive any more marketing emails. We may still write about a meeting, report or invoice you asked for.</p>;
  return <div><button className="btn btn-primary" disabled={st === "busy"} onClick={async () => { set("busy"); const r = await fetch(`/api/unsubscribe?l=${encodeURIComponent(l)}&s=${encodeURIComponent(s)}`, { method: "POST" }).catch(() => null); set(r?.ok ? "done" : "bad"); }}>{st === "busy" ? "Unsubscribing…" : "Unsubscribe me"}</button>{st === "bad" && <p role="alert" className="mt-3 font-medium text-danger">That didn&rsquo;t work. Write to contact@swapnilonline.com and we&rsquo;ll remove you.</p>}</div>;
}
