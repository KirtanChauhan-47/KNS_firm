import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { createQueryClient, keys, ServiceError } from "../../lib/query";
import type { Session } from "../../types/domain";
const mocks = vi.hoisted(() => ({ session: vi.fn(), logout: vi.fn() }));
vi.mock("../../services", () => ({ services: { auth: mocks } }));
import { AccountControl } from "./account-control";
import { AccountOverview } from "../../pages/account/account";
import { RequireRole } from "./session";
const session: Session = {
  profile: {
    id: "test-customer",
    name: "Asha Buyer",
    company: "",
    email: "private@example.test",
    role: "customer",
    status: "Registered",
    createdAt: "2026-12-12T00:00:00Z",
  },
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(null);
  mocks.logout.mockResolvedValue(undefined);
});
function setup(path = "/") {
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AccountControl />
        <Routes>
          <Route path="/" element={<p>Home</p>} />
          <Route path="/login" element={<p>Sign-in page</p>} />
          <Route element={<RequireRole />}>
            <Route path="/profile" element={<AccountOverview />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, user: userEvent.setup() };
}
it("offers guest actions and supports keyboard Escape and outside focus dismissal", async () => {
  const { user } = setup();
  const trigger = await screen.findByRole("button", { name: "Account" });
  await user.click(trigger);
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/login",
  );
  expect(screen.getByRole("link", { name: "Create account" })).toBeVisible();
  await user.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  await user.keyboard("{ArrowDown}");
  await waitFor(() =>
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveFocus(),
  );
  await user.click(screen.getByText("Home"));
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});
it("keeps restoration neutral", async () => {
  let resolve: (value: Session | null) => void = () => {};
  mocks.session.mockImplementationOnce(
    () =>
      new Promise<Session | null>((r) => {
        resolve = r;
      }),
  );
  setup();
  expect(
    screen.getByRole("button", { name: "Checking account" }),
  ).toBeDisabled();
  expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  await act(async () => resolve(null));
  expect(await screen.findByRole("button", { name: "Account" })).toBeEnabled();
});
it("retries a failed profile without presenting it as a guest", async () => {
  mocks.session.mockRejectedValueOnce(
    new ServiceError("NETWORK_ERROR", "Offline"),
  );
  const { user } = setup();
  await user.click(await screen.findByRole("button", { name: "Account" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Account details could not load",
  );
  expect(screen.queryByRole("link", { name: "Sign in" })).toBeNull();
  mocks.session.mockResolvedValue(session);
  await user.click(screen.getByRole("button", { name: "Retry account" }));
  expect(
    await screen.findByRole("button", { name: "Account for Asha Buyer" }),
  ).toBeVisible();
});
it.each(["customer", "admin"] as const)(
  "shows %s routes and details without leaking email in the header",
  async (role) => {
    mocks.session.mockResolvedValue({ profile: { ...session.profile, role } });
    const { user } = setup();
    await user.click(
      await screen.findByRole("button", { name: "Account for Asha Buyer" }),
    );
    expect(screen.queryByText(session.profile.email)).toBeNull();
    if (role === "admin") {
      expect(screen.queryByRole("link", { name: "My enquiries" })).toBeNull();
      expect(
        screen.getByRole("link", { name: "Admin dashboard" }),
      ).toHaveAttribute("href", "/admin");
      await user.click(
        screen.getByRole("link", { name: "Account details / My profile" }),
      );
      expect(
        await screen.findByText("Administrator", { exact: true }),
      ).toBeVisible();
    } else {
      expect(
        screen.getByRole("link", { name: "My enquiries" }),
      ).toHaveAttribute("href", "/account/enquiries");
    }
  },
);
it("renders the shared read-only profile and distinguishes missing fields", async () => {
  mocks.session.mockResolvedValue(session);
  setup("/profile");
  expect(await screen.findByText(session.profile.email)).toBeVisible();
  expect(screen.getByText("Not provided")).toBeVisible();
  expect(
    screen.getByRole("link", { name: "Reset your password by email" }),
  ).toHaveAttribute("href", "/forgot-password");
  expect(screen.queryByRole("textbox")).toBeNull();
});
it("reports failed logout honestly and clears private caches after confirmed success", async () => {
  mocks.session.mockResolvedValue(session);
  mocks.logout.mockRejectedValueOnce(
    new ServiceError("AUTH_ERROR", "Could not sign out."),
  );
  const { client, user } = setup();
  client.setQueryData(["admin", "users"], { secret: "private" });
  client.setQueryData(keys.history("other"), ["private"]);
  await user.click(
    await screen.findByRole("button", { name: "Account for Asha Buyer" }),
  );
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not sign out.",
  );
  expect(client.getQueryData(["admin", "users"])).toBeDefined();
  mocks.session.mockResolvedValue(null);
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(await screen.findByText("Sign-in page")).toBeVisible();
  await waitFor(() =>
    expect(client.getQueryData(["admin", "users"])).toBeUndefined(),
  );
  expect(client.getQueryData(keys.history("other"))).toBeUndefined();
});
