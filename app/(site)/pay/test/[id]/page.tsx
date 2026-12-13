import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocalDb, one } from "@/server/db";
import { verifySig } from "@/server/crypto";
import { inrExact } from "@/lib/format";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };
export default async function Page({ params, searchParams }: PageProps<"/pay/test/[id]">) {
  const { id } = await params, s = String((await searchParams).s ?? "");
  if (!isLocalDb() || !verifySig("pay", id, s)) notFound();
  const p = await one<{ amount: number; status: string; description: string }>("select amount, status, coalesce((select ref from invoices where id = payments.invoice_id), 'Digital Strategy Consultation') as description from payments where id = $1", [id]);
  if (!p) notFound();
  return (
    <div className="wrap max-w-[620px]! py-24"><p className="inline-block rounded bg-warn-soft px-2.5 py-1 text-[14.5px] font-semibold text-warn">Local test. No real payment is possible here.</p>
      <h1 className="display-md mt-5">{p.description}</h1><p className="mt-3 font-display text-[40px] font-bold tracking-tight text-ink">{inrExact(p.amount)}</p>
      {p.status === "created" ? <form method="post" action="/api/pay-test" className="mt-7"><input type="hidden" name="id" value={id} /><input type="hidden" name="s" value={s} /><button className="btn btn-primary">Mark as paid</button><p className="mt-4 text-[15px]">This page stands in for Razorpay while the site runs on the local database. It follows the same path as a real confirmation.</p></form> : <p className="mt-6 text-ink" role="status">{p.status === "paid" ? "Marked as paid." : `This payment is ${p.status}.`}</p>}
    </div>
  );
}
