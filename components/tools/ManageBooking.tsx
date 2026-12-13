"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSubmit } from "@/lib/client/use-submit";
import SlotPicker from "./SlotPicker";

export default function ManageBooking({ token, type }: { token: string; type: "discovery" | "strategy" }) {
  const [mode, setMode] = useState<"" | "move" | "cancel">(""), [slot, setSlot] = useState(""), router = useRouter();
  const { send, errors, sending } = useSubmit(`/api/bookings/${token}`, () => { setMode(""); setSlot(""); router.refresh(); });
  return (
    <div className="flex flex-col gap-6">
      {mode === "" && <p className="flex flex-wrap gap-3"><button className="btn btn-ghost" onClick={() => setMode("move")}>Choose another time</button><button className="btn btn-ghost" onClick={() => setMode("cancel")}>Cancel the meeting</button></p>}
      {mode === "move" && <><SlotPicker type={type} value={slot} onChange={setSlot} error={errors.form} /><p className="flex gap-3"><button className="btn btn-primary" disabled={!slot || sending} onClick={() => send({ action: "reschedule", starts_at: slot })}>{sending ? "Moving…" : "Move the meeting"}</button><button className="btn btn-ghost" onClick={() => setMode("")}>Keep the current time</button></p></>}
      {mode === "cancel" && <div><p className="text-ink">Cancel this meeting?{type === "strategy" && " If you have already paid, we'll contact you about the refund."}</p><p className="mt-4 flex gap-3"><button className="btn btn-primary" disabled={sending} onClick={() => send({ action: "cancel" })}>{sending ? "Cancelling…" : "Yes, cancel it"}</button><button className="btn btn-ghost" onClick={() => setMode("")}>Keep it</button></p>{errors.form && <p role="alert" className="mt-3 font-medium text-danger">{errors.form}</p>}</div>}
    </div>
  );
}
