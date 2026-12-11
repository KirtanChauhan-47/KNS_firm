import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import { createQueryClient } from "../../lib/query";
import { Login } from "../../pages/account/auth";
import { gateAccess } from "./session";

it("denies disabled and wrong-role sessions", () => {
  expect(gateAccess(false, "admin", "admin")).toBe("disabled");
  expect(gateAccess(true, undefined, "admin")).toBe("login");
  expect(gateAccess(true, "customer", "admin")).toBe("forbidden");
  expect(gateAccess(true, "admin", "admin")).toBe("allow");
});

it("fills a sample account, toggles password visibility and reports validation", async () => {
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Enter a valid email address.")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Fill buyer demo" }));
  expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(
    "buyer@example.test",
  );
  expect(screen.getByLabelText("Password", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
  await user.click(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password", { exact: true })).toHaveAttribute(
    "type",
    "text",
  );
});
