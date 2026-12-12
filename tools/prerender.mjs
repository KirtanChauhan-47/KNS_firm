// Explicit, fail-closed public snapshot build. No credentials, fixtures or private routes.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname, extname, sep } from "node:path";
import { chromium } from "@playwright/test";

const apiUrl = process.env.PRERENDER_API_URL?.replace(/\/$/, "");
if (!apiUrl || !/^https?:\/\//.test(apiUrl))
  throw new Error(
    "Set PRERENDER_API_URL to the public Worker /api URL. No fallback is used.",
  );
const siteUrl = (
  process.env.VITE_SITE_URL || "https://krishnanarmadaagro.com"
).replace(/\/$/, "");
const publicApi = new URL(apiUrl);
if (
  publicApi.username ||
  publicApi.password ||
  publicApi.search ||
  publicApi.hash ||
  !publicApi.pathname.endsWith("/api") ||
  (publicApi.protocol !== "https:" &&
    !["127.0.0.1", "localhost"].includes(publicApi.hostname))
)
  throw new Error(
    "Use a public HTTPS /api URL without credentials/query; HTTP is local-only.",
  );
const dist = resolve("frontend/dist");
const template = await readFile(resolve(dist, "index.html"), "utf8");
const products = [];
for (let page = 1; page <= 100; page++) {
  const response = await fetch(`${apiUrl}/products?page=${page}&pageSize=100`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error(
      `Public catalogue failed (${response.status}); snapshot cancelled.`,
    );
  const { data } = await response.json();
  if (
    !data ||
    !Array.isArray(data.items) ||
    !Number.isInteger(data.total) ||
    data.total > 10000
  )
    throw new Error("Invalid public catalogue contract.");
  for (const p of data.items) {
    if (!p.is_active || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug))
      throw new Error("Invalid published product.");
    products.push(p);
  }
  if (products.length >= data.total) break;
  if (page === 100 || !data.items.length)
    throw new Error("Incomplete public catalogue; snapshot cancelled.");
}
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    const file = resolve(dist, "." + path);
    if (file !== dist && !file.startsWith(dist + sep)) {
      res.writeHead(403).end();
      return;
    }
    let body;
    try {
      body = await readFile(file);
    } catch {
      body = template;
    }
    res.setHeader("Content-Type", mime[extname(file)] ?? "text/html");
    res.end(body);
  } catch {
    res.writeHead(500).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const local = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.platform === "win32"
      ? {
          executablePath:
            process.env.CHROME_PATH ||
            "C:/Program Files/Google/Chrome/Application/chrome.exe",
        }
      : {}),
  });
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  let failed = false;
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.slice(url.pathname.indexOf("/api") + 4);
    if (
      route.request().method() !== "GET" ||
      !/^\/products(?:\/[^/]+)?$/.test(path)
    ) {
      await route.abort();
      failed = true;
      return;
    }
    try {
      const response = await fetch(apiUrl + path + url.search, {
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) failed = true;
      await route.fulfill({
        status: response.status,
        contentType: "application/json",
        body: await response.text(),
      });
    } catch {
      failed = true;
      await route.abort();
    }
  });
  const routes = [
    "/",
    "/products",
    "/wholesale",
    "/our-farm",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    ...products.map((p) => "/products/" + p.slug),
    "/404",
  ];
  const snapshots = [];
  for (const path of routes) {
    failed = false;
    await page.goto(local + path, { waitUntil: "networkidle" });
    await page.locator("main h1").waitFor();
    await page.waitForFunction(() => !document.querySelector(".loading-box"));
    if (failed || (await page.locator("main [role=alert]").count()))
      throw new Error(`Public route failed: ${path}`);
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    if (canonical !== siteUrl + path)
      throw new Error(
        `Canonical mismatch for ${path}; set VITE_SITE_URL consistently at build and snapshot time.`,
      );
    snapshots.push([path, await page.content()]);
  }
  // Publish output only once all routes have passed. Root is captured as an anonymous visitor.
  for (const [path, html] of snapshots) {
    const target =
      path === "/404"
        ? resolve(dist, "404.html")
        : resolve(dist, "." + path, "index.html");
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, html);
  }
  const escape = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  await writeFile(
    resolve(dist, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes
      .filter((p) => p !== "/404")
      .map((p) => `<url><loc>${escape(siteUrl + p)}</loc></url>`)
      .join("")}</urlset>`,
  );
  await writeFile(
    resolve(dist, "_redirects"),
    [
      "/admin /index.html 200",
      "/admin/* /index.html 200",
      "/account /index.html 200",
      "/account/* /index.html 200",
      "/profile /index.html 200",
      "/login /index.html 200",
      "/register /index.html 200",
      "/forgot-password /index.html 200",
      "/reset-password /index.html 200",
      "/auth/* /index.html 200",
    ].join("\n") + "\n",
  );
  console.log(
    `Prerendered ${snapshots.length} anonymous public routes from ${products.length} published products. Rebuild after publication changes. Test Pages 404/routing before cutover.`,
  );
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
