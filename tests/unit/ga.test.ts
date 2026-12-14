import { expect, it } from "vitest";
import { isPublic } from "@/lib/client/ga";
const at = (p: string) => isPublic(`https://www.swapnilonline.com${p}`);

it.each(["/proposal/abc", "/website-audit/abc", "/assessment/result/abc", "/book/manage/abc?new=1", "/pay/test/7?s=x", "/unsubscribe?l=1&s=2", "/privacy/confirm?t=x",
  "/fit/result?score=3", "/login", "/admin/leads", "/portal", "/book?email=a@b.com", "/book?utm_source=a@b.com", "/?token=x"])("keeps %s from Google", (p) => expect(at(p)).toBe(false));
it.each(["/", "/book", "/book?type=strategy", "/website-audit", "/assessment", "/privacy", "/insights/manufacturing-b2b-leads", "/?utm_source=linkedin&utm_medium=post", "/?gclid=x", "/thank-you?for=request"])("counts %s", (p) => expect(at(p)).toBe(true));
it("treats a broken address as private", () => expect(isPublic("")).toBe(false));
