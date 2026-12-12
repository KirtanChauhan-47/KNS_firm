import { test, expect, login } from "./fixtures";
import { readFileSync } from "node:fs";

test("production CSP preserves public navigation and records local browser timing", async ({
  page,
  state,
}, testInfo) => {
  void state;
  const policy = readFileSync("frontend/public/_headers", "utf8")
    .split("\n")
    .find((line) => line.includes("Content-Security-Policy:"))!
    .split("Content-Security-Policy:")[1]
    .trim();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("http://localhost:4173/**", async (route) => {
    if (!route.request().isNavigationRequest()) return route.fallback();
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: {
        ...response.headers(),
        "Content-Security-Policy": policy,
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const timing = await page.evaluate(() => {
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    return {
      domContentLoadedMs: navigation.domContentLoadedEventEnd,
      navigationMs: navigation.duration,
      transferredBytes: resources.reduce(
        (total, item) => total + item.transferSize,
        0,
      ),
      javascriptResources: resources.filter((item) => item.name.endsWith(".js"))
        .length,
      adminChartLoaded: resources.some((item) =>
        item.name.includes("overview-"),
      ),
    };
  });
  expect(timing.adminChartLoaded).toBe(false);
  await testInfo.attach("local-production-timing", {
    body: JSON.stringify(timing, null, 2),
    contentType: "application/json",
  });
  console.log(
    "Local production browser timing (fixture API; no throttling):",
    JSON.stringify(timing),
  );
  await page.screenshot({ path: "test-results/sprint03-home-desktop.png" });
  await page
    .getByRole("link", { name: "Products", exact: true })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
test("guest header works by keyboard and mobile disclosure", async ({
  page,
  state,
}) => {
  void state;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const account = page.getByRole("button", { name: "Account", exact: true });
  await account.focus();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await account.click();
  await expect(
    page.getByRole("link", { name: "Create account", exact: true }),
  ).toBeVisible();
  await page.getByRole("heading", { level: 1 }).click();
  await expect(account).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 320, height: 800 });
  await page
    .getByRole("button", { name: "Open navigation", exact: true })
    .click();
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});
test("admin header never links to customer guard; profile and logout survive Back and refresh", async ({
  page,
  state,
}) => {
  void state;
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, true);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Account for Fixture Administrator" })
    .click();
  await expect(
    page.getByRole("link", { name: "Manage products", exact: true }),
  ).toHaveAttribute("href", "/admin/products");
  await expect(
    page.getByRole("link", { name: "My enquiries", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Account details / My profile" })
    .click();
  await expect(
    page.getByText("admin@example.test", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Administrator", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Account details", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText(/signed out successfully/);
  await page.goBack();
  await page.reload();
  await expect(
    page.getByText("admin@example.test", { exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
  await login(page);
  await page.goto("/profile");
  await expect(
    page.getByText("buyer@example.test", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("admin@example.test", { exact: true }),
  ).toHaveCount(0);
});
test("profile errors retry, provisioning refreshes role, and expiry clears access", async ({
  page,
  state,
}) => {
  await login(page);
  state.failProfile = true;
  await page.goto("/profile");
  await expect(
    page.getByText("Profile temporarily unavailable.", { exact: true }),
  ).toBeVisible();
  state.failProfile = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByText("buyer@example.test", { exact: true }),
  ).toBeVisible();
  state.promoted = true;
  await page.getByRole("button", { name: "Refresh account details" }).click();
  await expect(page.getByText("Administrator", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "Admin dashboard", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  state.expired = true;
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?notice=expired/);
  await expect(page.getByRole("status")).toHaveText(/session expired/);
});
test("failed sign-out remains honest before confirmed retry", async ({
  page,
  state,
}) => {
  await login(page);
  state.failLogout = true;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/account$/);
  state.failLogout = false;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/notice=signed-out/);
});

test("switches accounts in one mounted application without old private UI", async ({
  page,
  state,
}) => {
  void state;
  await login(page, true);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("buyer@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("illustrative-test-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(
    page.getByText("buyer@example.test", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Fixture Administrator", { exact: false }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Admin dashboard", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Your enquiries", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No enquiries yet", exact: true }),
  ).toBeVisible();
});
test("real dashboard handles all ranges, zero data, pagination, filters and query failure", async ({
  page,
  state,
}) => {
  await login(page, true);
  await expect(
    page.getByText("No product views recorded", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Unavailable", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("No recent activity", { exact: true }),
  ).toBeVisible();
  for (const days of [7, 30, 90]) {
    await page
      .getByRole("button", { name: `Last ${days} days`, exact: true })
      .click();
    await page.getByText("View daily traffic figures").click();
    await expect(page.locator(".chart-table tbody tr")).toHaveCount(days);
    await page.getByText("View daily traffic figures").click();
  }
  state.activity = Array.from({ length: 23 }, (_, i) => ({
    id: `fixture-${i}`,
    createdAt: new Date().toISOString(),
    type: i % 2 ? "product_view" : "whatsapp_clicked",
    label: `Illustrative activity ${i}`,
  }));
  await page.getByRole("button", { name: "Refresh dashboard" }).click();
  await expect(
    page.getByText("Illustrative activity 0", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Page 2 of 3", { exact: true })).toBeVisible();
  await page.getByLabel("Activity type").selectOption("product_view");
  await expect(
    page.getByText("Illustrative activity 1", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Illustrative activity 0", { exact: true }),
  ).toHaveCount(0);
  state.failAnalytics = true;
  await page.getByRole("button", { name: "Refresh dashboard" }).click();
  await expect(
    page.getByText("Reports temporarily unavailable.", { exact: true }),
  ).toBeVisible();
  state.failAnalytics = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Daily website traffic" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({
    path: "test-results/sprint03-dashboard-mobile.png",
    fullPage: true,
  });
});
