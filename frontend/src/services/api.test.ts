import { afterEach, expect, it, vi } from "vitest";
vi.mock("./supabase", () => ({ supabase: null }));
import { api } from "./api";
afterEach(() => vi.unstubAllGlobals());
it("optional event authentication failures never expire the normal website session", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json(
        { error: { code: "INVALID_SESSION", message: "Expired" } },
        { status: 401 },
      ),
    ),
  );
  const expired = vi.fn();
  window.addEventListener("kns:session-expired", expired);
  await expect(
    api("/events", { method: "POST", body: "{}" }, true, { optional: true }),
  ).rejects.toThrow("Expired");
  expect(expired).not.toHaveBeenCalled();
  await expect(api("/auth/me")).rejects.toThrow("Expired");
  expect(expired).toHaveBeenCalledTimes(1);
  window.removeEventListener("kns:session-expired", expired);
});
