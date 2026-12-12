import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  config: { tracking: true, preview: false },
}));
vi.mock("../../config/site", () => ({ config: mocks.config }));
vi.mock("../../services/api", () => ({ api: mocks.api }));
import {
  setTrackingPreference,
  track,
  trackingContext,
  trackRoute,
} from "./tracking";
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  mocks.api.mockReset().mockResolvedValue({ accepted: true });
  mocks.config.tracking = true;
  mocks.config.preview = false;
  window.history.replaceState(null, "", "/");
});
describe("optional first-party tracking", () => {
  it("classifies only allowlisted campaign medium and drops all URL metadata", () => {
    setTrackingPreference(true);
    window.history.replaceState(
      null,
      "",
      "/products?utm_medium=email&utm_campaign=private@example.test",
    );
    track("page_view");
    const body = JSON.parse(mocks.api.mock.calls[0][1].body);
    expect(body.referrer_source).toBe("campaign");
    expect(body.page_path).toBe("/products");
    expect(JSON.stringify(body)).not.toMatch(/private|utm_|example.test/);
  });
  it("defaults off, uses a tab UUID after opt-in and stops on opt-out", () => {
    expect(trackingContext("/products")).toBeUndefined();
    setTrackingPreference(true);
    const first = trackingContext("/products");
    expect(first?.session_id).toMatch(/^[a-f0-9-]{36}$/);
    expect(trackingContext("/products")?.session_id).toBe(first?.session_id);
    setTrackingPreference(false);
    expect(trackingContext("/products")).toBeUndefined();
    expect(sessionStorage.getItem("kns:analytics-session")).toBeNull();
  });
  it("drops admin/private/query paths, development and preview traffic", () => {
    setTrackingPreference(true);
    for (const path of [
      "/admin",
      "/account",
      "/products?email=private",
      "/reset-password",
    ])
      expect(trackingContext(path)).toBeUndefined();
    track("page_view", { role: "admin" });
    mocks.config.tracking = false;
    track("page_view");
    expect(mocks.api).not.toHaveBeenCalled();
  });
  it("deduplicates StrictMode route effects and never blocks on event failures", () => {
    setTrackingPreference(true);
    mocks.api.mockRejectedValue(new Error("Offline"));
    trackRoute("/wholesale");
    trackRoute("/wholesale");
    expect(mocks.api).toHaveBeenCalledTimes(2);
    for (const [, options] of mocks.api.mock.calls) {
      const body = JSON.parse(options.body);
      expect(body).not.toHaveProperty("user_id");
      expect(body).not.toHaveProperty("created_at");
      expect(body.page_path).toBe("/wholesale");
    }
    expect(() =>
      track("whatsapp_clicked", { pagePath: "/contact" }),
    ).not.toThrow();
  });
});
