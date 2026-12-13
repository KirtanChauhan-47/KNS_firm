# Cloudflare deployment — 2026-12-13

Subsequent custom-domain preparation supersedes the temporary canonical/API configuration in this initial deployment record. See [DOMAIN-CUTOVER.md](DOMAIN-CUTOVER.md). The apex remains attached to the old Worker until separately approved.

The completed Sprint 1–3 application is deployed to new Cloudflare resources using the existing Supabase project. The existing HTML Worker and custom domain remain live and unchanged. The owner reports successful signed-in and email checks, and the human-completed guest contact enquiry was independently confirmed persisted by its supplied reference.

## URLs and release configuration

| Resource           | Value                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Frontend           | https://kns-agro-web.pages.dev                                                             |
| API                | https://kns-agro-api.krishna-narmada-agrosolutions.workers.dev/api                         |
| API health         | https://kns-agro-api.krishna-narmada-agrosolutions.workers.dev/api/health                  |
| Admin              | https://kns-agro-web.pages.dev/admin                                                       |
| Supabase           | Existing project `ovbchogyqdcqrjdnnoyk`; no new project, migration, seed or role change    |
| Worker             | New `kns-agro-api`, `APP_ENV=production`                                                   |
| Pages              | New `kns-agro-web`, production branch `main`, Direct Upload                                |
| API allowed origin | Exactly `https://kns-agro-web.pages.dev`                                                   |
| Tracking / preview | Backend tracking and frontend tracking/preview all `false`; no Pages Web Analytics tag     |
| Turnstile          | Real Managed widget supplied by owner; exact temporary frontend hostname, action `enquiry` |
| Retention          | Existing daily schedule `17 3 * * *` UTC; existing 90-day retention setting retained       |

Source application code was verified against GitHub `main`, commit `618ef2c49ed39bfebb86bba5cf0f5b9892aad228`; its push CI run `49029789903` succeeded. Deployment configuration and this evidence are recorded in a subsequent release documentation commit. No application feature code changed.

Worker release after secrets: `bfd28574-34ca-4a2a-a2b6-860136f7c5cf`. Turnstile-enabled Pages deployment: `06c4b582-f059-4727-b308-2b2122ee0e0c`. Use the stable frontend URL above: random per-deployment hostnames are deliberately outside the CORS, Turnstile and Auth allowlists.

The Worker has server-only secrets named `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `TURNSTILE_SECRET_KEY` and `RATE_LIMIT_SALT`. Existing Supabase credentials were reused; a cryptographically random 48-byte rate salt was generated. Secret values were sent directly to Cloudflare's authenticated API and were not printed or committed. Frontend bundles were checked against the actual backend private key and contained no match.

Pages production variables contain only public configuration: `VITE_SITE_URL` and `VITE_API_BASE_URL` as above, existing `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY`, the owner's `VITE_TURNSTILE_SITE_KEY`, `VITE_TRACKING_ENABLED=false`, `VITE_ENABLE_PREVIEW=false`, and `NODE_VERSION=24.24.0`. Direct Upload serves the locally built artifact; editing Pages variables alone does not rebuild it. There is no Git-triggered deployment pipeline. Cloudflare documents that [Direct Upload projects cannot switch to Git integration](https://developers.cloudflare.com/pages/get-started/direct-upload/); a future Git-integrated project would be a separate deliberate change.

## Verification

- `npm.cmd run verify`: passed strict frontend/backend/tool types, lint, **32 frontend + 51 backend tests**, React production build and Worker production dry run. The initial restricted execution failed at Wrangler filesystem access; the normal-access rerun passed.
- `npm.cmd run test:browser`: **14 passed**, including catalogue/forms, customer/admin fixture workflows, role changes, logout/cache isolation, keyboard access, reduced motion and 320 px layouts. These are fixture checks, not live signed-in evidence.
- Final root verification passed again with the actual production frontend origins and finalized Worker configuration. Default `format:check` reported 57 unchanged files because this Windows checkout has `core.autocrlf=true`; `prettier --check . --end-of-line auto` passed. Changed documents were formatted and `git diff --check` passed; unrelated files were not rewritten.
- Live API: health 200; catalogue 200 with three existing published records; detail 200; missing product 404. Unapproved origin 403, approved preflight 204. Guest identity/history and every admin read endpoint return 401; invalid bearer returns 401. Invalid enquiry returns 400. After Turnstile setup, an otherwise valid enquiry without a token returns 400 `TURNSTILE_REQUIRED`.
- Live Supabase: email provider enabled, signups enabled, email confirmation required. Anonymous profile/enquiry/item/event reads denied. Both Sprint 3 report RPCs are present and deny anonymous execution (`42501`). No managed migration or destructive integration suite was run against the reused database.
- Live frontend: **16 direct routes** returned the SPA successfully; private routes redirected guests to login. Verified CSP, `nosniff`, frame denial and private-route `noindex`; runtime canonicals use the temporary origin. Five public/form routes fit 320 px. No runtime errors, preview-auth controls or visitor-tracking requests were observed in the browser smoke.
- Real Turnstile JavaScript loaded successfully (200 after its normal redirect). The managed widget did not automatically complete in headless Chrome; no challenge was bypassed. The owner subsequently completed a real contact submission. A targeted database query using the supplied reference independently matched exactly one saved contact enquiry, status `new`, guest-owned. The reference and contact contents are not committed. This verifies the real frontend → Turnstile → Worker → Supabase persistence path.
- Owner-reported manual checks passed: homepage/catalogue, contact form and Turnstile, customer login/history/logout, admin login/dashboard/users/products/enquiries, new registration/verification email and password recovery email. These are owner-reported results, distinct from the automated checks and targeted persistence verification.
- The existing three public products are illustrative development records. One is titled “Illustrative Draft Product” but is currently marked published in the reused database; the API correctly follows its publication flag. No catalogue record was changed. Review/unpublish test records and publish reviewed business content before custom-domain launch.
- Both configured rate-limit bindings and the random salt are present. Thirteen invalid enquiry probes (a short burst followed by spaced requests) returned validation errors, with no `429` observed. Cloudflare counters are approximate and per location, but effective live rate enforcement remains unverified; do not treat configuration or fixture tests as proof. No abuse control was bypassed or replaced.
- `knas`: settings and deployment metadata exactly matched the pre-deployment snapshot; modification timestamp remains `2026-11-07T06:58:28.193841Z`. Its active version remains `d7bcdeb1-10eb-45ac-96ac-3fd513e7bd32`. `krishnanarmadaagro.com` is still attached to `knas` as a Worker Custom Domain. No DNS, domain attachment, old Worker or billing mutation was performed.

The ordinary SPA build was deployed; public prerender was not enabled. The existing static sitemap still targets the future custom domain and includes baseline product URLs: regenerate it from the reviewed published catalogue before domain cutover. Worker CPU/load, scheduled execution, SMTP delivery and backup/restore are not established by the checks above. No paid service or plan was activated.

## Required Supabase dashboard settings

The owner reports that the URL changes below have been saved. No Supabase management credential was available to independently inspect these dashboard-only settings.

1. Open project `ovbchogyqdcqrjdnnoyk` → **Authentication → URL Configuration**.
2. Set **Site URL** to `https://kns-agro-web.pages.dev`.
3. Add these two exact **Redirect URLs**, with no wildcard:
   - `https://kns-agro-web.pages.dev/auth/callback`
   - `https://kns-agro-web.pages.dev/reset-password`
4. Retain only existing local/other callbacks that are still needed by the shared project. Never add a blanket `*.pages.dev` allowlist.
5. Under **Authentication → Sign In / Providers → Email**, retain email/password and **Confirm email**. Keep confirmation/recovery templates using the supported confirmation URL. PKCE links must open in the browser that requested them.
6. Under **Authentication → Email → SMTP Settings**, verify a functioning sender and delivery. If no suitable SMTP provider already exists, configure an approved provider within existing free allowances; do not purchase/upgrade a service. Supabase's default mailer is restricted and unsuitable for general customer delivery. See [SMTP guidance](https://supabase.com/docs/guides/auth/auth-smtp) and [exact redirect guidance](https://supabase.com/docs/guides/auth/redirect-urls).
7. Retain existing tables, grants, policies, private-schema isolation and trusted profile roles. Both reporting RPCs exist, so do not rerun the Sprint 2/3 migrations or development seed. If an admin is missing, independently verify its Auth UUID/email and use the reviewed, narrowly targeted SQL in README; never set roles through client metadata.

The owner elected to test signed-in workflows manually instead of supplying test credentials and reported the successful results listed above. No test credentials were collected and no existing account was impersonated. Guest enquiry persistence was independently verified by reference. The destructive managed integration suite and multi-account ownership/write tests were not run against the reused project. For further acceptance, use clearly labelled test enquiries and reviewed unpublished products; do not change unrelated customer records or publish test products. Preserve denial of customer access to `/admin`, ownership isolation, expiry/refresh and logout/Back behavior. Record references and pass/fail without credentials or contact contents. Full business launch acceptance remains pending the documented rate/content/operations review items.

## Repeat a deployment without changing domains

Keep the root lockfile and existing ignored local configuration. For a fresh checkout, configure public Supabase/Turnstile keys privately in `frontend/.env.local`; backend secrets already live in the new Worker. In a dedicated PowerShell session from the repository root:

```powershell
$env:VITE_SITE_URL = 'https://kns-agro-web.pages.dev'
$env:VITE_API_BASE_URL = 'https://kns-agro-api.krishna-narmada-agrosolutions.workers.dev/api'
$env:VITE_ENABLE_PREVIEW = 'false'
$env:VITE_TRACKING_ENABLED = 'false'
$env:WRANGLER_SEND_METRICS = 'false'
$env:WRANGLER_HIDE_BANNER = 'true'
npm.cmd ci
npm.cmd run verify
npm.cmd run test:browser
npx.cmd wrangler deploy --cwd backend --env production
npm.cmd run build -w frontend
npx.cmd wrangler pages deploy frontend/dist --project-name kns-agro-web --branch main
```

Do not run the database-writing live integration suite against this reused project. Do not use `--force` on routine Pages uploads. Wrangler 4.173.1 required `pages project create ... --force` only for initial creation, to honor the requested Pages resource instead of its new automatic Workers delegation. No new CLI/package was installed.

## Future custom-domain cutover — not executed

This is an attachment/DNS cutover inside the existing Cloudflare zone, not a registrar or nameserver transfer. The zone is already active in the client's account. Execute only after the owner approves cutover and the remaining live workflows pass.

1. Export the current DNS zone from **Cloudflare → krishnanarmadaagro.com → DNS → Records → Import and Export**. Save existing Worker domain/route mappings, current Pages/Worker versions and a Supabase backup privately. Preserve every MX/TXT/SPF/DKIM/DMARC and unrelated DNS record. The current token cannot read DNS records or zone Worker routes; do those inspections in the dashboard. API export needs **Zone → DNS → Read**. Future record mutations need **Zone → DNS → Edit**, scoped only to this zone; changing matching Worker routes additionally needs **Zone → Workers Routes → Edit**. No unrestricted token is needed.
2. In **Workers & Pages → kns-agro-api → Settings → Domains & Routes → Add → Custom Domain**, add `api.krishnanarmadaagro.com`. Let Cloudflare create the record/certificate, then verify `https://api.krishnanarmadaagro.com/api/health`. Leave the old HTML Worker's apex attachment intact during this preparation. See [Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
3. Update production API `ALLOWED_ORIGINS` to exactly `https://kns-agro-web.pages.dev,https://krishnanarmadaagro.com` during transition. Keep the salt, Supabase secrets, Turnstile checks and tracking disabled. Deploy only `kns-agro-api`. Keep the temporary origin until rollback/testing no longer needs it.
4. In the same Turnstile widget's hostname settings, add exactly `krishnanarmadaagro.com`. Retain `kns-agro-web.pages.dev` for rollback/testing; keep action `enquiry` and pre-clearance off. Add `www` only if the app will actually run there rather than redirect.
5. In Supabase Auth URL Configuration, add `https://krishnanarmadaagro.com/auth/callback` and `https://krishnanarmadaagro.com/reset-password`; set Site URL to `https://krishnanarmadaagro.com`. Retain exact temporary callbacks during transition. Recheck confirmation/recovery email templates and delivery.
6. Set frontend `VITE_SITE_URL=https://krishnanarmadaagro.com` and `VITE_API_BASE_URL=https://api.krishnanarmadaagro.com/api` in both Pages production configuration and the local build environment. Keep the same public Supabase/Turnstile keys and tracking/preview false. Regenerate the sitemap from the actual reviewed public catalogue, run verification/browser checks, rebuild and Direct Upload to **kns-agro-web**. Pages environment changes alone do not update the artifact.
7. At the approved cutover window, open **Workers & Pages → knas → Settings → Domains & Routes** and remove only the `krishnanarmadaagro.com` Custom Domain attachment. **Retain the `knas` Worker and its code/deployment.** Then immediately open **kns-agro-web → Custom domains → Set up a custom domain**, enter `krishnanarmadaagro.com` and follow Cloudflare's confirmation flow. It should create/update the apex CNAME (flattened by Cloudflare) to `kns-agro-web.pages.dev`. Inspect any apex-conflict prompt carefully; change only the old website mapping. Do not delete unrelated records. Do not just change a CNAME while leaving the old Worker Custom Domain or an intercepting `/*` route active. See [Pages custom-domain procedure](https://developers.cloudflare.com/pages/configuration/custom-domains/).
8. Wait for the Pages domain and TLS certificate to show Active. Keep canonical apex. If `www` is desired, associate `www.krishnanarmadaagro.com` with the Pages project too, then add a host-specific 301 redirect before the SPA fallback in `_redirects`: `https://www.krishnanarmadaagro.com/* https://krishnanarmadaagro.com/:splat 301`. Rebuild/upload and verify HTTPS and preserved paths/query strings. Otherwise leave unrelated `www` configuration untouched.
9. Verify HTTPS, canonical/robots/sitemap, public products, direct SPA/private routes, security headers, CORS, real Turnstile submission and persistence, customer ownership/login/logout/recovery and admin/report flows on the custom domain. Confirm no tracking requests and monitor free-plan usage/errors/CPU. Do not activate billing/add-ons.
10. Rollback if necessary: remove the apex attachment from **kns-agro-web**, re-add `krishnanarmadaagro.com` as a Custom Domain on the retained **knas** Worker, and restore only the saved website DNS/route mapping as needed. A DNS-only reversal may be insufficient because the original site is a Worker Custom Domain. Retain the new app's temporary URLs. For an app-only regression, use the previous Pages deployment or Worker version instead; do not undo database migrations or restore a database without separate incident approval.

Creating the Turnstile widget required manual dashboard work because the existing OAuth scopes omit **Account → Turnstile → Edit** (API permission **Turnstile Sites Write**). The owner completed that setup without expanding the Wrangler token. No additional permission is required for the completed temporary deployment.
