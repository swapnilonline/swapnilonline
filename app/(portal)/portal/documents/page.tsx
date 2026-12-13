import type { Metadata } from "next";
import { ActionForm, Check, Field, Select, Submit } from "@/components/admin/forms";
import { FileField } from "@/components/admin/FileField";
import { Empty, Head, Panel, Table, Td } from "@/components/admin/ui";
import { ACCEPT_FILES } from "@/server/storage";
import { dateIST } from "@/lib/format";
import { uploadFile } from "../actions";
import { portal } from "../data";
export const metadata: Metadata = { title: "Documents and reports" };
export default async function Page() {
  const { companies, data: docs } = await portal((q) => q<{ id: string; title: string; kind: string; size_bytes: number; created_at: Date }>("select id, title, kind, size_bytes, created_at from documents order by created_at desc"));
  return <><Head title="Documents and reports" /><div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">{docs.length === 0 ? <Panel><Empty>Reports and shared files will appear here.</Empty></Panel> : <Table caption="Documents" min={460} head={["Name", "Kind", "Added", { t: "Size", right: true }]}>{docs.map((d) => <tr key={d.id}><Td><a className="tlink" href={`/api/files/${d.id}`}>{d.title}</a></Td><Td>{{ document: "Document", report: "Report", contract: "Contract", brand: "Brand file" }[d.kind]}</Td><Td>{dateIST(d.created_at)}</Td><Td right>{Math.max(1, Math.round(d.size_bytes / 1024))} KB</Td></tr>)}</Table>}
    {companies.length > 0 && <Panel title="Send us a file"><ActionForm action={uploadFile} clear className="flex flex-col gap-4">{companies.length === 1 ? <input type="hidden" name="company" value={companies[0].id} /> : <Select label="Company" name="company" defaultValue={companies[0].id} options={companies.map((c) => ({ value: c.id, label: c.name }))} />}<FileField accept={ACCEPT_FILES} hint="PDF, Word, Excel or image, up to 4 MB" /><Field label="What is it?" name="title" optional /><Check name="brand">It&rsquo;s a logo or brand file</Check><div><Submit>Upload</Submit></div></ActionForm></Panel>}</div></>;
}
