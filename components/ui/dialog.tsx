"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({ title, description, side, className, children }: { title: string; description?: string; side?: "left" | "right"; className?: string; children: React.ReactNode }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-midnight/60" />
      <D.Content
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-y-auto bg-surface p-6 text-body shadow-xl focus:outline-none",
          side ? "inset-y-0 w-[min(88vw,360px)]" : "left-1/2 top-1/2 max-h-[88dvh] w-[min(94vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-lg",
          side === "left" && "left-0", side === "right" && "right-0", className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <D.Title className="text-[20px] font-bold text-ink">{title}</D.Title>
          <D.Close className="-mr-2 -mt-1 grid size-10 place-items-center rounded-md hover:bg-surface-2" aria-label="Close"><X size={20} /></D.Close>
        </div>
        {description ? <D.Description className="-mt-2 text-[15px] text-ink-soft">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
        {children}
      </D.Content>
    </D.Portal>
  );
}
