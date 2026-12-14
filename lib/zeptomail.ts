/**
 * ZeptoMail (now part of Zoho CPaaS) sends one-to-one messages: receipts, confirmations, reports and sign-in links.
 * Its terms forbid newsletters and promotional email, so marketing messages must never come through here.
 */
export type ZeptoMessage = { to: string; subject: string; html: string; text: string; replyTo?: string; reference?: string; attachments?: { filename: string; content: Buffer }[] };

const HOSTS = /^(api\.zeptomail|cpaas\.zoho)\.(in|com|eu|com\.au|com\.cn|jp|sa|ca)$/;
export const zeptoConfigured = () => !!process.env.ZEPTOMAIL_TOKEN && !!process.env.EMAIL_FROM;
/** A token only works in the region its account was opened in. Accounts opened in India use the .in address. */
export function zeptoUrl(): string {
  const host = (process.env.ZEPTOMAIL_HOST || "cpaas.zoho.in").trim().toLowerCase();
  if (!HOSTS.test(host)) throw new Error("ZEPTOMAIL_HOST isn't a ZeptoMail address");
  return `https://${host}/v1.1/email`;
}
/** Reads `Name <address>` or a plain address. */
export function parseAddress(s: string): { address: string; name?: string } {
  const m = s.trim().match(/^"?([^"<]*?)"?\s*<([^<>\s]+)>$/);
  return m ? { address: m[2], ...(m[1] ? { name: m[1] } : {}) } : { address: s.trim() };
}
const TYPES: Record<string, string> = { pdf: "application/pdf", ics: "text/calendar", png: "image/png", jpg: "image/jpeg", csv: "text/csv", txt: "text/plain" };

export function zeptoRequest(m: ZeptoMessage): RequestInit {
  const reply = m.replyTo ?? process.env.EMAIL_REPLY_TO;
  return {
    method: "POST",
    // The dashboard shows the token with its prefix, so accept it copied either way.
    headers: { authorization: `Zoho-enczapikey ${process.env.ZEPTOMAIL_TOKEN!.trim().replace(/^zoho-enczapikey\s+/i, "")}`, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      from: parseAddress(process.env.EMAIL_FROM!), to: [{ email_address: { address: m.to } }], subject: m.subject, htmlbody: m.html, textbody: m.text,
      ...(reply ? { reply_to: [parseAddress(reply)] } : {}), ...(m.reference ? { client_reference: m.reference } : {}),
      ...(m.attachments?.length ? { attachments: m.attachments.map((a) => ({ name: a.filename, mime_type: TYPES[a.filename.split(".").pop()!.toLowerCase()] ?? "application/octet-stream", content: a.content.toString("base64") })) } : {}),
      // Click tracking would pass private sign-in and report links through another address.
      track_clicks: false, track_opens: false,
    }),
  };
}
