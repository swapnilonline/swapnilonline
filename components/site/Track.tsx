"use client";
import { useEffect, useRef } from "react";
import type { EventName } from "@/lib/events";
import { track } from "@/lib/client/track";
export default function Track({ name, props }: { name: EventName; props?: Record<string, string> }) {
  const sent = useRef(false);
  useEffect(() => { if (!sent.current) { sent.current = true; track(name, props); } }, [name, props]);
  return null;
}
