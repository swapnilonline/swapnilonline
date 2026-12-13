import "server-only";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { one, query, type Q } from "./db";

export type Channel = "email" | "whatsapp";
export { CONSENT_TEXT };
/** One spelling per address, so a consent or an opt-out always finds its match. */
export const normalise = (channel: Channel, a: string) => {
  if (channel === "email") return a.trim().toLowerCase();
  const d = a.replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? `91${d}` : d;
};

export async function recordConsent(c: { leadId?: string | null; channel: Channel; address: string; status: "granted" | "withdrawn"; source: string; wording?: string; ipHash?: string }, on?: Q) {
  const address = normalise(c.channel, c.address);
  await query("insert into consents (lead_id, address, channel, status, wording, source, ip_hash) values ($1,$2,$3,$4,$5,$6,$7)",
    [c.leadId ?? null, address, c.channel, c.status, c.wording ?? (c.status === "granted" ? CONSENT_TEXT[c.channel] : ""), c.source, c.ipHash ?? null], on);
  // A fresh, explicit opt-in lifts an earlier unsubscribe. It never lifts a bounce, complaint or manual block.
  if (c.status === "granted") await query("delete from suppressions where channel = $1 and address = $2 and reason = 'unsubscribed'", [c.channel, address], on);
}

export async function hasMarketingConsent(channel: Channel, address: string, on?: Q): Promise<boolean> {
  const r = await one<{ status: string }>("select status from consents where channel = $1 and address = $2 and purpose = 'marketing' order by created_at desc limit 1", [channel, normalise(channel, address)], on);
  return r?.status === "granted";
}

export async function suppressionOf(channel: Channel, address: string, on?: Q): Promise<string | null> {
  return (await one<{ reason: string }>("select reason from suppressions where channel = $1 and address = $2", [channel, normalise(channel, address)], on))?.reason ?? null;
}

export async function optOut(channel: Channel, address: string, reason: "unsubscribed" | "bounced" | "complained" | "manual" | "deleted", source: string) {
  const a = normalise(channel, address);
  await query("insert into suppressions (channel, address, reason) values ($1,$2,$3) on conflict (channel, address) do update set reason = case when suppressions.reason = 'unsubscribed' then excluded.reason else suppressions.reason end", [channel, a, reason]);
  if (reason === "unsubscribed" || reason === "manual") await recordConsent({ channel, address: a, status: "withdrawn", source });
  const leads = await query<{ id: string }>(channel === "email" ? "select id from leads where email = $1" : "select id from leads where regexp_replace(phone, '\\D', '', 'g') = $1", [a]);
  if (channel === "email") {
    const { stopSequences } = await import("./automation");
    for (const l of leads) await stopSequences(l.id, reason);
  }
  for (const l of leads) await query("insert into lead_activities (lead_id, type, summary) values ($1,'consent',$2)", [l.id, `${channel === "email" ? "Email" : "WhatsApp"} stopped: ${reason}`]);
}
