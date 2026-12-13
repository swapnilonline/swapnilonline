import type { Metadata } from "next";
import { ActionForm, Area, Field, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel } from "@/components/admin/ui";
import { ONBOARDING } from "@/lib/onboarding";
import { dateTime } from "@/lib/format";
import { saveOnboarding } from "../actions";
import { portal } from "../data";
export const metadata: Metadata = { title: "Onboarding form" };
export default async function Page() {
  const { companies, data } = await portal((q) => q<{ customer_id: string; data: Record<string, string>; submitted_at: Date | null }>("select customer_id, data, submitted_at from onboarding_submissions"));
  return <><Head title="Onboarding form" sub="About fifteen minutes. Save and come back whenever you like." /><div className="max-w-3xl"><p className="mb-6 rounded-lg border border-line bg-surface p-4 text-ink"><strong>Please never send a password here.</strong> For every tool, invite us as a user. That way you can remove our access at any time.</p>
    {companies.length === 0 && <Panel><Empty>There&rsquo;s no form for your account yet.</Empty></Panel>}{companies.map((c) => { const r = data.find((x) => x.customer_id === c.id); return <ActionForm key={c.id} action={saveOnboarding} className="mb-10 flex flex-col gap-5"><input type="hidden" name="company" value={c.id} />{companies.length > 1 && <h2 className="text-[21px]">{c.name}</h2>}{r?.submitted_at && <p className="text-teal">Sent {dateTime(r.submitted_at)}. You can still change your answers.</p>}
      {ONBOARDING.map((g) => <Panel key={g.id} title={g.title}>{g.intro && <p className="mb-4">{g.intro}</p>}<div className="flex flex-col gap-5">{g.fields.map((f) => { const p = { label: f.label, name: f.id, hint: f.hint, optional: !["legal_name", "objectives", "stakeholders"].includes(f.id), defaultValue: r?.data[f.id] ?? "" }; return f.type === "area" ? <Area key={f.id} {...p} rows={3} /> : <Field key={f.id} {...p} />; })}</div></Panel>)}
      <div className="flex flex-wrap gap-2"><Submit name="do" value="submit">{r?.submitted_at ? "Send again" : "Send to Swapnil"}</Submit><Submit variant="outline" name="do" value="save">Save for later</Submit></div></ActionForm>; })}</div></>;
}
