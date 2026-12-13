import "server-only";
import { INDUSTRIES, TURNOVER, TIMELINE, CHALLENGES, label } from "@/lib/options";
import { DEFINITIONS, questionsOf } from "@/lib/assessment";
import { AREAS } from "@/lib/audit-checks";
import { dateIST, inrExact } from "@/lib/format";
import { baseUrl } from "@/lib/site";
import type { Resource } from "@/content/platform/resources";
import type { StoredAssessment } from "../assessments";
import { mergedChecks, type Audit } from "../audits";
import { getServices } from "../content";
import { PROPOSAL_SECTIONS, type Proposal, type ProposalItem } from "../proposals";
import type { Invoice } from "../billing";
import type { SiteCopy } from "@/content/platform/site-copy";
import { A, Bar, Bullets, C, Doc, H2, Md, st, Table, Text, toPdf, View } from "./kit";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export async function assessmentPdf(a: StoredAssessment): Promise<Buffer> {
  const r = a.result!, x = a.answers, def = DEFINITIONS[a.kind], b = baseUrl();
  const services = (await getServices()).filter((s) => r.services.includes(s.slug));
  const profile: string[][] = a.kind === "health" ? [
    ["Business", x.business_name], ["Industry", label(INDUSTRIES, x.industry)], ["Turnover", label(TURNOVER, x.turnover)], ["Website", x.website_url ?? "Not given"],
    ["Main challenge", label(CHALLENGES, x.challenge)], ["Wanted outcome", questionsOf(def).find((q) => q.id === "desired_outcome")?.options?.find((o) => o.value === x.desired_outcome)?.label ?? ""], ["Wants to start", label(TIMELINE, x.timeline)],
  ] : [];
  return toPdf(
    <Doc title={def.name} subject={`${def.name.replace("Assessment", "Report")}, ${dateIST(a.completed_at ?? new Date())}`}>
      <Text style={st.h1}>{a.kind === "health" ? `Business health report for ${x.business_name}` : "AI readiness report"}</Text>
      <View style={[st.row, { alignItems: "center", backgroundColor: C.tint, padding: 18, marginTop: 10, borderRadius: 4 }]}>
        <View style={{ width: 118 }}><Text style={{ fontFamily: "Manrope", fontWeight: 700, fontSize: 46, lineHeight: 1.1, color: C.navy }}>{r.total}</Text><Text style={[st.soft, { marginTop: 6 }]}>out of 100</Text></View>
        <View style={{ flex: 1 }}><Text style={[st.h3, { fontSize: 13 }]}>{r.band}</Text><Text style={{ marginTop: 3 }}>{r.summary}</Text></View>
      </View>
      {a.narrative?.intro && <Text style={{ marginTop: 14 }}>{a.narrative.intro}</Text>}
      {profile.length > 0 && <><H2>Business profile</H2><View style={{ flexDirection: "row", flexWrap: "wrap" }}>{profile.filter(([, v]) => v).map(([k, v]) => <View key={k} style={{ width: "50%", paddingRight: 14, marginBottom: 6 }}><Text style={[st.soft, { fontSize: 8.5 }]}>{k}</Text><Text style={st.strong}>{v}</Text></View>)}</View></>}
      <H2>Score by area</H2>
      {r.categories.map((c) => <View key={c.id} style={[st.row, { alignItems: "center", marginBottom: 6 }]}><Text style={{ width: 150 }}>{c.label}</Text><Bar value={c.score} max={c.max} /><Text style={{ width: 60, textAlign: "right" }}>{`${c.score} of ${c.max}`}</Text></View>)}
      <Text style={[st.soft, { fontSize: 8.5, marginTop: 6 }]}>Scores come from your own answers and fixed points for each answer. This is a planning aid. It is not a scientific study or an industry benchmark.</Text>
      {r.opportunities.length > 0 && <>
        <H2>{`Your ${r.opportunities.length === 1 ? "improvement opportunity" : `${r.opportunities.length} improvement opportunities`}`}</H2>
        {r.opportunities.map((o, i) => <View key={o.title} style={[st.rule, { paddingVertical: 9 }]} wrap={false}><Text style={st.h3}>{`${i + 1}. ${o.title}`}</Text><Text style={{ marginTop: 2 }}>{o.why}</Text><Text style={{ marginTop: 3 }}><Text style={st.strong}>What to do: </Text>{o.action}</Text></View>)}
        <H2>Priority matrix</H2>
        <Table head={["Opportunity", "Area", "Likely effect", "Effort"]} flex={[3, 1.6, 1, 1]} rows={r.opportunities.map((o) => [o.title, o.category, cap(o.impact), cap(o.effort)])} />
      </>}
      <H2>Your first 30 days</H2><Bullets items={r.plan30} numbered />
      <H2>A suggested 90-day roadmap</H2>
      {r.roadmap90.map((p) => <View key={p.period} style={{ marginBottom: 8 }} wrap={false}><Text style={st.h3}>{`${p.period}: ${p.focus}`}</Text><Bullets items={p.steps} /></View>)}
      {services.length > 0 && <><H2>Where we could help</H2>{services.map((s) => <Text key={s.slug} style={{ marginBottom: 4 }}><A href={`${b}/solutions/${s.slug}`}>{s.title}</A>{`: ${s.outcome}`}</Text>)}</>}
      <View style={{ marginTop: 20, padding: 16, backgroundColor: C.navy, borderRadius: 4 }} wrap={false}><Text style={{ color: "#fff", fontFamily: "Manrope", fontWeight: 700, fontSize: 13 }}>Would you like to talk it through?</Text><Text style={{ color: "#C8D0DD", marginTop: 3 }}>A 20-minute discovery call is free. Choose a time at {b}/book</Text></View>
    </Doc>);
}

const MARK = { good: "Good", attention: "Needs attention", problem: "Problem", not_assessed: "Not assessed" };
export async function auditPdf(a: Audit): Promise<Buffer> {
  const checks = mergedChecks(a), p = a.measurements.pagespeed, n = (v: number | null | undefined) => (typeof v === "number" ? `${v} / 100` : "Not assessed");
  return toPdf(
    <Doc title="Website audit" subject={`Website audit, ${dateIST(a.created_at)}`}>
      <Text style={st.h1}>Website audit</Text><Text>{a.final_url ?? a.url}</Text>
      <H2>Measured by Google PageSpeed Insights (mobile)</H2>
      {!p?.available && <Text style={{ marginBottom: 6 }}>{`Not assessed. ${p?.reason ?? ""}.`}</Text>}
      <Table head={["Measure", "Result"]} flex={[2, 1]} rows={[["Performance", n(p?.scores.performance)], ["Accessibility", n(p?.scores.accessibility)], ["SEO", n(p?.scores.seo)], ["Best practices", n(p?.scores["best-practices"])], ["Largest element appears", p?.metrics.lcp?.display ?? "Not assessed"], ["Layout movement", p?.metrics.cls?.display ?? "Not assessed"], ["Time blocked by scripts", p?.metrics.tbt?.display ?? "Not assessed"]]} />
      <Text style={[st.soft, { fontSize: 8.5, marginTop: 6 }]}>Figures come from one test and change a little each time. We add no overall score of our own.</Text>
      {AREAS.map((ar) => { const list = checks.filter((c) => c.area === ar.id); return list.length ? <View key={ar.id}><H2>{ar.label}</H2>{list.map((c) => <View key={c.id} style={[st.row, st.rule, { paddingVertical: 6 }]} wrap={false}><View style={{ width: 100 }}><Text style={[st.strong, { color: { good: C.teal, attention: C.gold, problem: "#B42318", not_assessed: C.soft }[c.status] }]}>{MARK[c.status]}</Text><Text style={[st.soft, { fontSize: 8 }]}>{c.method === "manual" ? "Manual review" : "Automated check"}</Text></View><View style={{ flex: 1 }}><Text style={st.h3}>{c.label}</Text><Text>{c.detail}</Text></View></View>)}</View> : null; })}
      <H2>What next</H2><Text>Fix anything marked “Problem” first. For the manual checks, ask someone outside your company to try your website on a phone, or <A href={`${baseUrl()}/book`}>book a call</A> and we will go through it together.</Text>
    </Doc>);
}

export async function proposalPdf(p: Proposal & { items: ProposalItem[]; business_name: string; lead_name: string }): Promise<Buffer> {
  const one = p.items.filter((i) => i.kind === "one_time"), mon = p.items.filter((i) => i.kind === "monthly");
  const block = (title: string, items: ProposalItem[], total: number) => items.length ? <View><H2>{title}</H2><Table head={["Item", "Quantity", "Price", "Amount"]} flex={[4, 1, 1.4, 1.4]} right={[1, 2, 3]} rows={items.map((i) => [i.description, String(i.quantity), inrExact(i.unit_price), inrExact(i.quantity * i.unit_price)])} /><Text style={[st.strong, { textAlign: "right", marginTop: 6, paddingRight: 8 }]}>{`Total ${inrExact(total)} + GST ${p.gst_rate}%`}</Text></View> : null;
  return toPdf(
    <Doc title={p.title} subject={`Proposal ${p.ref}`}>
      <Text style={st.h1}>{p.title}</Text><Text>{`Prepared for ${[p.lead_name, p.business_name].filter(Boolean).join(", ")}`}</Text><Text style={st.soft}>{`Valid until ${p.valid_until ? dateIST(p.valid_until) : "further notice"}`}</Text>
      {PROPOSAL_SECTIONS.map(([k, t]) => p.content[k]?.trim() || k === "terms" ? <View key={k}><H2>{t}</H2><Md text={p.content[k] ?? ""} />{k === "terms" && <>{block("One-time investment", one, p.one_time_total)}{block("Monthly investment", mon, p.monthly_total)}</>}</View> : null)}
    </Doc>);
}

export async function invoicePdf(i: Invoice & { customer_name: string; billing_address: string | null; gstin: string | null }, s: SiteCopy): Promise<Buffer> {
  return toPdf(
    <Doc title={`Invoice ${i.ref}`} subject={`Invoice ${i.ref}`}>
      <Text style={st.h1}>{`Invoice ${i.ref}`}</Text>
      <View style={[st.row, { marginTop: 10 }]}>
        <View style={{ flex: 1 }}><Text style={st.soft}>From</Text><Text style={st.strong}>{s.company_legal}</Text><Text>{s.billing_address}</Text>{s.gstin ? <Text>{`GSTIN ${s.gstin}`}</Text> : null}</View>
        <View style={{ flex: 1 }}><Text style={st.soft}>To</Text><Text style={st.strong}>{i.customer_name}</Text>{i.billing_address ? <Text>{i.billing_address}</Text> : null}{i.gstin ? <Text>{`GSTIN ${i.gstin}`}</Text> : null}</View>
        <View style={{ width: 130 }}><Text style={st.soft}>Issued</Text><Text>{i.issued_on ? dateIST(i.issued_on) : "Draft"}</Text><Text style={st.soft}>Due</Text><Text>{i.due_on ? dateIST(i.due_on) : "-"}</Text></View>
      </View>
      <H2>Items</H2>
      <Table head={["Description", "Quantity", "Price", "Amount"]} flex={[4, 1, 1.4, 1.4]} right={[1, 2, 3]} rows={i.items.map((x) => [x.description, String(x.quantity), inrExact(x.unit_price), inrExact(x.quantity * x.unit_price)])} />
      <View style={{ alignSelf: "flex-end", width: 230, marginTop: 12 }}>{[["Subtotal", i.subtotal], [`GST ${i.gst_rate}%`, i.gst_amount], ["Total", i.total]].map(([k, v], n) => <View key={k} style={[st.row, { justifyContent: "space-between", paddingVertical: 3 }]}><Text style={n === 2 ? st.strong : {}}>{k}</Text><Text style={n === 2 ? st.strong : {}}>{inrExact(v as number)}</Text></View>)}</View>
      <Text style={{ marginTop: 20 }}>{i.status === "paid" ? "Paid. Thank you." : i.status === "void" ? "This invoice has been cancelled." : `Pay online from your client portal: ${baseUrl()}/portal/invoices`}</Text>
    </Doc>);
}

export async function resourcePdf(r: Resource): Promise<Buffer> {
  return toPdf(<Doc title={r.title} subject={cap(r.kind)}><Text style={st.h1}>{r.title}</Text><Text>{r.description}</Text>
    {r.content.map((s) => <View key={s.title}><H2>{s.title}</H2>{s.items.map((x) => <View key={x} style={[st.row, { marginBottom: 7 }]} wrap={false}>{r.kind === "checklist" ? <View style={{ width: 10, height: 10, borderWidth: 1, borderColor: C.soft, marginRight: 10, marginTop: 2 }} /> : <Text style={{ width: 16, color: C.soft }}>•</Text>}<Text style={{ flex: 1 }}>{x}</Text></View>)}</View>)}
    <Text style={{ marginTop: 24 }}>Find more at <A href={`${baseUrl()}/resources`}>swapnilonline.com/resources</A></Text></Doc>);
}
