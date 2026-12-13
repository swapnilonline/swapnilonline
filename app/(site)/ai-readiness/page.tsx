import type { Metadata } from "next";
import Assessment from "@/components/tools/Assessment";
import { PageHead } from "@/components/site/blocks";
export const metadata: Metadata = { title: "AI Readiness Assessment", description: "Nine questions that show whether your business is ready to use AI in sales and marketing, and what to prepare first.", alternates: { canonical: "/ai-readiness" } };
export default function Page() { return <><PageHead className="pb-6! sm:pb-8!" crumbs={[["Free tools", "/free-tools"], ["AI readiness"]]} title="Is your business ready for AI?" lede="Two minutes. Think of one task you'd like help with, and answer for that task." /><Assessment kind="ai_readiness" /></>; }
