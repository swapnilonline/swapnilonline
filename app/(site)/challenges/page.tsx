import type { Metadata } from "next";
import Problems from "@/components/home/Problems";
import { Closing, PageHead } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Business Challenges", description: "Six situations established businesses recognise: lost enquiries, missed follow-ups, rising ad costs, scattered data, low visibility and AI confusion, each with a first step.", alternates: { canonical: "/challenges" } };
export default function Page() {
  return <><PageHead crumbs={[["Business challenges"]]} title="Start with the problem you can feel." lede="You don't need to know which service you want. Find the situation that sounds familiar, try the first step, and come back if it isn't enough." /><section className="bg-surface"><div className="wrap section"><Problems /></div></section><Closing title="Not sure which one it is?" body="The assessment looks at all of them in about four minutes and tells you where to start." primary={{ href: "/assessment", label: "Check My Business Health" }} secondary={{ href: "/book", label: "Talk to Swapnil" }} /></>;
}
