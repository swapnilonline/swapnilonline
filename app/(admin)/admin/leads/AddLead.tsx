"use client";
import { Plus } from "lucide-react";
import { ActionForm, Area, Field, Select, Submit } from "@/components/admin/forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { INDUSTRIES, type Option } from "@/lib/options";
import { addLead } from "./actions";
export default function AddLead({ sources }: { sources: Option[] }) {
  return <Dialog><DialogTrigger asChild><Button><Plus /> Add lead</Button></DialogTrigger><DialogContent title="Add a lead" description="For enquiries that came by phone, at an event or through a referral. If the email is already on file, this is added to that lead."><ActionForm action={addLead} className="grid gap-4 sm:grid-cols-2"><Field label="Name" name="name" optional /><Field label="Business" name="business_name" optional /><Field label="Email" name="email" type="email" optional /><Field label="Mobile" name="phone" type="tel" optional /><Select label="Industry" name="industry" optional options={INDUSTRIES} /><Select label="Source" name="source_id" optional options={sources} /><Area className="sm:col-span-2" label="What do they need?" name="note" optional rows={3} /><div className="sm:col-span-2"><Submit>Add lead</Submit></div></ActionForm></DialogContent></Dialog>;
}
