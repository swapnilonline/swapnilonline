import "server-only";
import { join } from "node:path";
import { LOGO_BOX, LOGO_COLOURS, LOGO_DOT, LOGO_RING, LOGO_WORD } from "@/lib/logo";
import { Document, Font, Link, Page, Path, renderToBuffer, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";

const f = (n: string) => join(process.cwd(), "assets/fonts", n);
let ready = false;
function fonts() {
  if (ready) return;
  Font.register({ family: "Inter", fonts: [400, 500, 600, 700].map((w) => ({ src: f(`Inter-${w}.ttf`), fontWeight: w })) });
  Font.register({ family: "Manrope", fonts: [600, 700, 800].map((w) => ({ src: f(`Manrope-${w}.ttf`), fontWeight: w })) });
  Font.registerHyphenationCallback((w) => [w]);
  ready = true;
}

export const C = { navy: "#0B1628", blue: "#2457E6", teal: "#087F72", gold: "#80602C", body: "#344054", soft: "#5D6779", line: "#E5E7EB", tint: "#F8F8F5" };
export const st = StyleSheet.create({
  page: { paddingTop: 44, paddingBottom: 60, paddingHorizontal: 48, fontFamily: "Inter", fontSize: 10, lineHeight: 1.5, color: C.body },
  top: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 12, marginBottom: 26 },
  foot: { position: "absolute", left: 48, right: 48, top: 802, height: 14, lineHeight: 1.2, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: C.soft },
  h1: { fontFamily: "Manrope", fontWeight: 700, fontSize: 25, color: C.navy, lineHeight: 1.15, marginBottom: 8 },
  h2: { fontFamily: "Manrope", fontWeight: 700, fontSize: 14.5, color: C.navy, lineHeight: 1.25, marginTop: 22, marginBottom: 8 },
  h3: { fontWeight: 600, fontSize: 10.5, color: C.navy },
  soft: { color: C.soft }, row: { flexDirection: "row" }, strong: { fontWeight: 600, color: C.navy },
  cell: { paddingVertical: 7, paddingRight: 8 }, rule: { borderBottomWidth: 1, borderBottomColor: C.line },
  link: { color: C.blue, textDecoration: "underline" },
});

export function Doc({ title, subject, children }: { title: string; subject: string; children: React.ReactNode }) {
  fonts();
  return (
    <Document title={title} author="Swapnil Shiwalay" subject={subject} language="en-IN">
      <Page size="A4" style={st.page}>
        <View style={st.top} fixed><View><Svg viewBox={LOGO_BOX} style={{ width: 127, height: 18 }}><Path d={LOGO_WORD} fill={LOGO_COLOURS.word} fillRule="evenodd" /><Path d={LOGO_RING} fill={LOGO_COLOURS.ring} fillRule="evenodd" /><Path d={LOGO_DOT} fill={LOGO_COLOURS.dot} /></Svg><Text style={[st.soft, { fontSize: 8.5, marginTop: 6 }]}>Swapnil Shiwalay, Digital Business Strategist & AI Growth Consultant</Text></View><Text style={[st.soft, { fontSize: 8.5 }]}>{subject}</Text></View>
        <View style={st.foot} fixed><Text>Shiwalay Digital Pvt. Ltd., Mumbai · swapnilonline.com</Text><Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} /></View>
        {children}
      </Page>
    </Document>
  );
}
export const H2 = ({ children }: { children: React.ReactNode }) => <Text style={st.h2} minPresenceAhead={60}>{children}</Text>;
export const Bullets = ({ items, numbered }: { items: string[]; numbered?: boolean }) => <View>{items.map((x, i) => <View key={i} style={[st.row, { marginBottom: 4 }]} wrap={false}><Text style={{ width: 16, color: C.soft }}>{numbered ? `${i + 1}.` : "•"}</Text><Text style={{ flex: 1 }}>{x}</Text></View>)}</View>;
export const Bar = ({ value, max }: { value: number; max: number }) => <View style={{ height: 5, backgroundColor: C.line, borderRadius: 3, flex: 1 }}><View style={{ height: 5, width: `${(value / max) * 100}%`, backgroundColor: C.teal, borderRadius: 3 }} /></View>;
export const A = ({ href, children }: { href: string; children: React.ReactNode }) => <Link src={href} style={st.link}>{children}</Link>;

/** Columns sized by `flex`; numbers align right. */
export function Table({ head, rows, flex, right = [] }: { head: string[]; rows: string[][]; flex: number[]; right?: number[] }) {
  const align = (i: number) => (right.includes(i) ? ("right" as const) : ("left" as const));
  return (
    <View>
      <View style={[st.row, st.rule]}>{head.map((h, i) => <Text key={i} style={[st.cell, st.soft, { flex: flex[i], fontSize: 9, textAlign: align(i) }]}>{h}</Text>)}</View>
      {rows.map((r, n) => <View key={n} style={[st.row, st.rule]} wrap={false}>{r.map((c, i) => <Text key={i} style={[st.cell, { flex: flex[i], textAlign: align(i) }, i === 0 ? st.strong : {}]}>{c}</Text>)}</View>)}
    </View>
  );
}

/** The small part of Markdown used in proposals: paragraphs, bullets, numbered lines and bold. */
export function Md({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <Text key={i} style={st.strong}>{p.slice(2, -2)}</Text> : p));
  return <View>{text.split(/\r?\n/).filter((l) => l.trim()).map((l, i) => {
    const m = l.match(/^\s*(?:([-*])|(\d+)[.)])\s+(.*)$/);
    return m ? <View key={i} style={[st.row, { marginBottom: 3 }]}><Text style={{ width: 16, color: C.soft }}>{m[1] ? "•" : `${m[2]}.`}</Text><Text style={{ flex: 1 }}>{inline(m[3])}</Text></View> : <Text key={i} style={{ marginBottom: 6 }}>{inline(l.replace(/^#+\s*/, ""))}</Text>;
  })}</View>;
}
export const toPdf = (el: React.ReactElement) => renderToBuffer(el as never) as Promise<Buffer>;
export { Text, View };
