"use client";
import { track } from "@/lib/client/track";
import { site } from "@/lib/site";

export default function WhatsAppLink({ place, text, className, children }: { place: string; text?: string; className?: string; children: React.ReactNode }) {
  const n = site.whatsapp || "919819359393";
  return <a href={`https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`} target="_blank" rel="noreferrer" className={className} onClick={() => track("whatsapp_clicked", { place })}>{children}</a>;
}
