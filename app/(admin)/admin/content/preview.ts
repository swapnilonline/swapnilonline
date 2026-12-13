"use server";
import { renderMarkdown } from "@/lib/markdown";
import { requireStaff } from "@/server/auth";
export async function previewMarkdown(text: string): Promise<string> { await requireStaff("content.write"); return renderMarkdown(String(text).slice(0, 60_000)); }
