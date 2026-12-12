import { test, expect, fillEnquiry, login } from "./fixtures";

test("catalogue pagination, planned details and guest enquiry use real adapters", async ({
  page,
  state,
}) => {
  await page.goto("/products");
  await expect(page.getByText("25 products", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();
  await page.getByLabel("Search products").fill("Product 02");
  await expect(page.getByText("1 product", { exact: false })).toBeVisible();
  await page
    .getByRole("link", { name: "Illustrative Product 02", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Illustrative Product 02", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Planned", { exact: true }).first(),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Request Wholesale Quote", exact: true })
    .last()
    .click();
  await expect(page.getByLabel("Product", { exact: true })).toHaveValue(
    "44444444-4444-4444-8444-000000000002",
  );
  await page
    .getByRole("button", { name: "Submit enquiry", exact: true })
    .click();
  await expect(page.getByText("Enter at least two characters.")).toBeVisible();
  await fillEnquiry(page);
  await page
    .getByRole("button", { name: "Submit enquiry", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Enquiry received" }),
  ).toBeVisible();
  expect(state.submissions).toHaveLength(1);
  expect(state.submissions[0]).not.toHaveProperty("user_id");
  expect(state.events).toEqual([]);
});
test("account restores on reload, shows owned history and denies admin", async ({
  page,
  state,
}) => {
  await login(page);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Account details", exact: true }),
  ).toBeVisible();
  await page.goto("/wholesale?product=illustrative-product-1");
  await fillEnquiry(page);
  await page
    .getByRole("button", { name: "Submit enquiry", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Enquiry received" }),
  ).toBeVisible();
  await page.goto("/account/enquiries");
  await expect(page.getByText("TEST-ENQUIRY-1", { exact: true })).toBeVisible();
  expect(state.enquiries[0].user_id).toBe(
    "11111111-1111-4111-8111-111111111111",
  );
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "This page is for administrators." }),
  ).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?notice=signed-out$/);
  await page.goto("/account/enquiries");
  await expect(page).toHaveURL(/\/login$/);
});
test("admin pagination, status persistence and product publication", async ({
  page,
  state,
}) => {
  state.enquiries.push({
    id: "66666666-6666-4666-8666-000000000001",
    reference: "TEST-ADMIN-ENQUIRY",
    created_at: "2026-12-12T00:00:00Z",
    user_id: null,
    contact_name: "Fixture Guest",
    company_name: "Illustrative Company",
    business_type: "Other",
    email: "guest@example.test",
    phone: "+91 12345 67890",
    city: "Test City",
    state: "Test State",
    additional_requirements: "Illustrative requirement",
    status: "new",
    items: [],
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page, true);
  await expect(
    page.getByRole("heading", { name: "Daily website traffic" }),
  ).toBeVisible();
  await expect(page.getByText("Show sample data")).toHaveCount(0);
  await page.getByRole("link", { name: "Users", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByLabel("Search users").fill("Fixture Buyer 25");
  await expect(
    page.getByRole("rowheader", { name: "Fixture Buyer 25", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Enquiries", exact: true }).click();
  await page.getByRole("button", { name: /View enquiry/ }).click();
  await page.getByLabel("Enquiry status").selectOption("Quoted");
  await page.getByRole("button", { name: "Save status" }).click();
  await expect(page.getByText("Status saved.", { exact: true })).toBeVisible();
  expect(state.enquiries[0].status).toBe("quoted");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Products", exact: true }).click();
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await page
    .getByLabel("Product name", { exact: true })
    .fill("Browser Created Product");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Illustrative browser product created in an intercepted test only.");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.products.at(-1)?.is_active).toBe(false);
  await page.getByLabel("Search products").fill("Browser Created");
  await page
    .getByRole("button", { name: "Edit Browser Created Product", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Published in public catalogue" })
    .check();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(state.products.at(-1)?.is_active).toBe(true);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.getByRole("button", { name: "Open admin navigation" }).click();
  await expect(
    page.getByRole("link", { name: "Users", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Users", exact: true }).click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("errors and empty data stay visible without sample fallback", async ({
  page,
  state,
}) => {
  state.failProducts = true;
  await page.goto("/products");
  await expect(
    page.getByText("Catalogue is temporarily unavailable."),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  state.failProducts = false;
  state.products = [];
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("heading", { name: "No products to display" }),
  ).toBeVisible();
});
test("registration, recovery requests and keyboard form errors", async ({
  page,
  state,
}) => {
  void state;
  await page.goto("/register");
  await page
    .getByRole("textbox", { name: "Full name", exact: true })
    .fill("Fixture Registration");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("register@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("illustrative-test-password");
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
  await page.goto("/forgot-password");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("buyer@example.test");
  await page.getByRole("button", { name: "Request password reset" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
  await page.goto("/contact");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.getByText("Enter at least two characters.")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Name", exact: true }),
  ).toBeFocused();
});
test("public layouts stay within 320px and preserve reduced motion", async ({
  page,
  state,
}) => {
  void state;
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/products", "/wholesale", "/contact", "/login"]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
    }
  }
  await expect(page.locator("html")).toBeVisible();
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBe(true);
});
test("ordinary production has no demo auth or fabricated catalogue on API failure", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: { code: "NOT_CONFIGURED", message: "Service not configured." },
      },
    }),
  );
  await page.goto("http://localhost:4173/login");
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Fill buyer demo" }),
  ).toHaveCount(0);
  await page.goto("http://localhost:4173/products");
  await expect(page.getByText("Service not configured.")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.goto("http://localhost:4173/contact");
  await expect(
    page.getByText(
      "The enquiry security check is not configured. Please use the published contact details.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send message", exact: true }),
  ).toBeDisabled();
});
