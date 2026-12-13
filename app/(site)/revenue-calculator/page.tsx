import type { Metadata } from "next";
import Calculator from "@/components/tools/Calculator";
import { PageHead } from "@/components/site/blocks";
export const metadata: Metadata = { title: "Revenue Leakage Calculator", description: "Use your own enquiries, conversion rate and sale value to see what a different conversion rate could mean. Plain arithmetic with every assumption shown.", alternates: { canonical: "/revenue-calculator" } };
export default function Page() { return <><PageHead crumbs={[["Free tools", "/free-tools"], ["Revenue leakage calculator"]]} title="What could better follow-up be worth?" lede="Change the figures to match your business. The answer is arithmetic on your numbers, with nothing added by us." /><Calculator /></>; }
