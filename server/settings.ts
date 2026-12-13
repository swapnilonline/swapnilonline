import "server-only";
import { cache } from "react";
import { SITE_DEFAULTS } from "@/content/platform/site-copy";
import { DEFAULT_RULES } from "@/lib/lead-scoring";
import { DEFAULT_AVAILABILITY } from "@/lib/slots";
import { DEFAULT_MESSAGING } from "@/lib/sequence-rules";
import { dbEnabled, json, one, query, type Q } from "./db";

export const SETTING_DEFAULTS = {
  site: SITE_DEFAULTS,
  booking: {
    availability: DEFAULT_AVAILABILITY,
    discovery_minutes: 20,
    strategy_minutes: 60,
    strategy_fee: 5000,
    charge_gst: false,
    /** Used when Google Calendar isn't connected. */
    meeting_url: "",
    hold_minutes: 30,
  },
  messaging: { ...DEFAULT_MESSAGING, marketing_enabled: true, whatsapp_marketing_enabled: false, approve_marketing: false },
  lead_scoring: DEFAULT_RULES,
  goals: {
    /** Set in Settings → Goals and billing. */
    mrr_target: 0,
    composition: [] as { label: string; category: string; count: number; amount: number }[],
  },
  billing: { gst_rate: 18, due_days: 7, terms: "Payment within 7 days of the invoice date. GST extra as applicable." },
  assistant: { enabled: true, greeting: "Hello. I'm an AI assistant trained on Swapnil's approved information. I can explain services and pricing, suggest a diagnostic or help you book. For anything important, I'll pass you to Swapnil." },
};
export type Settings = typeof SETTING_DEFAULTS;
export type SettingKey = keyof Settings;

/** Stored values sit on top of the defaults, so a new default never needs a migration. */
export const getSetting = cache(async <K extends SettingKey>(key: K): Promise<Settings[K]> => readSetting(key));

/** Same, but readable inside a transaction or a background job. */
export async function readSetting<K extends SettingKey>(key: K, on?: Q): Promise<Settings[K]> {
  const d = SETTING_DEFAULTS[key];
  if (!dbEnabled()) return d;
  const r = await one<{ value: Partial<Settings[K]> }>("select value from site_settings where key = $1", [key], on);
  return { ...d, ...(r?.value ?? {}) };
}

export async function saveSetting<K extends SettingKey>(key: K, value: Partial<Settings[K]>, userId: string | null) {
  await query(
    `insert into site_settings (key, value, updated_by) values ($1, $2, $3)
     on conflict (key) do update set value = site_settings.value || excluded.value, updated_by = excluded.updated_by`,
    [key, json(value), userId]);
}
