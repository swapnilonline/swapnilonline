import { beforeEach, expect, it, vi } from "vitest";

const jar = { getAll: vi.fn(() => []), set: vi.fn() };
const server = { verifyOtp: vi.fn(), updateUser: vi.fn() }, admin = { updateUserById: vi.fn() };
let cookies: { setAll: (l: { name: string; value: string; options: object }[]) => void };
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("@supabase/ssr", () => ({ createServerClient: (_: string, __: string, o: { cookies: typeof cookies }) => { cookies = o.cookies; return { auth: server }; } }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { admin } }) }));

beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "x"); });
const adapter = async () => (await import("@/server/auth/supabase")).supabaseAuth;

it("lets someone with two-step sign-in reset a forgotten password", async () => {
  server.verifyOtp.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  server.updateUser.mockResolvedValue({ error: { code: "insufficient_aal" } });
  admin.updateUserById.mockResolvedValue({ error: null });
  expect(await (await adapter()).setPassword("a long new password", "recovery:hash")).toBe(true);
  expect(admin.updateUserById).toHaveBeenCalledWith("u1", { password: "a long new password" });
});
it("changes nothing when the link is wrong or used", async () => {
  server.verifyOtp.mockResolvedValue({ data: { user: null }, error: { code: "otp_expired" } });
  expect(await (await adapter()).setPassword("a long new password", "recovery:hash")).toBe(false);
  expect(admin.updateUserById).not.toHaveBeenCalled();
});
it("keeps the sign-in cookie out of reach of page scripts", async () => {
  server.verifyOtp.mockResolvedValue({ data: { user: null }, error: {} });
  await (await adapter()).setPassword("x", "recovery:hash");
  cookies.setAll([{ name: "sb", value: "v", options: { httpOnly: false, maxAge: 5 } }]);
  expect(jar.set).toHaveBeenCalledWith("sb", "v", expect.objectContaining({ httpOnly: true, sameSite: "lax", maxAge: 5 }));
});
