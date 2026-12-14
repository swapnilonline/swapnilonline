/** Shared by the live:* commands: hidden questions, and the Git-ignored file that keeps the live settings. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseEnv } from "node:util";

const FILE = ".env.live";
export const readLive = (): Record<string, string | undefined> => (existsSync(FILE) ? parseEnv(readFileSync(FILE, "utf8")) : {});
const lines = (o: Record<string, string | undefined>) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join("\n") + "\n";

export const copy = (text: string) => process.platform === "darwin" && spawnSync("pbcopy", { input: text }).status === 0;
/** Saves the settings and puts only the new ones on the clipboard. Returns whether the clipboard worked. */
export function saveLive(env: Record<string, string>): boolean {
  writeFileSync(FILE, lines({ ...readLive(), ...env }), { mode: 0o600 });
  return copy(lines(env));
}
export function ask(label: string, hidden = true): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((done) => {
    rl.question(label, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); done(a.trim().replace(/^["']|["']$/g, "")); });
    if (hidden) (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => {};
  });
}
/** Asks until the answer looks right, and says something arrived, because hidden typing looks like nothing happened. */
export async function want(label: string, ok: RegExp, hint: string, hidden = true): Promise<string> {
  for (;;) {
    const a = await ask(label, hidden);
    if (ok.test(a)) { if (hidden) console.log(`   Received ${a.length} characters.`); return a; }
    console.log(`   ${a ? hint : "Nothing arrived."} Please try again.`);
  }
}
