# Apex domain switch preparation — 2026-12-13

The new app is prepared on https://kns-agro-web.pages.dev with canonical `https://krishnanarmadaagro.com` and API `https://api.krishnanarmadaagro.com/api`. The apex still serves the old HTML site through `knas`. **No apex detachment or DNS mutation has been performed or authorised.** The owner must explicitly approve the final switch before executing the procedure below.

## Prepared configuration

- Production backend CORS allows exactly `https://krishnanarmadaagro.com` and `https://kns-agro-web.pages.dev`. Tracking remains false; existing secrets, rate bindings and retention schedule are preserved.
- `frontend/.env.production` versions public canonical/API defaults and tracking/preview false. Existing ignored local files supply public Supabase/Turnstile keys; no credentials belong in the versioned file. Vite's production-mode defaults override the ordinary local defaults; explicit shell variables and `.env.production.local` can override them, so inspect those before later builds. See [Vite environment precedence](https://vite.dev/guide/env-and-mode).
- Pages production environment settings match the artifact. Pages Direct Upload needs a rebuild/upload to change bundled values. Normal root `npm.cmd run build` now produces the custom-domain configuration without temporary URL overrides.
- Existing CSP already permits the custom API, Supabase and Turnstile; it was retained. SPA fallback and private-route security headers are retained.
- The owner has attached the custom API hostname, configured Supabase Site URL plus exact production callbacks, and added the apex to the existing Turnstile widget while retaining Pages. Provider keys remain unchanged. Auth uses the same Supabase project, PKCE and fixed same-origin callbacks.

Supabase expected production settings: Site URL `https://krishnanarmadaagro.com`; exact Redirect URLs `https://krishnanarmadaagro.com/auth/callback` and `https://krishnanarmadaagro.com/reset-password`. Keep exact Pages callback entries while Pages remains a supported test origin. Dashboard settings are owner-confirmed; backend/service keys do not provide management access to independently read the URL allowlist. The canonical setting does not move an active session between origins: browsers store sessions separately, so users sign in on the apex after cutover. Email links should open in the browser that requested them.

Production Worker version: `d4dd1272-28b7-4e8b-9b47-1b781470af1e`.
Prepared Pages deployment: `30373b29-a5bf-460b-89c1-ae621dc61fab`.
Previous Pages deployment for application rollback: `06c4b582-f059-4727-b308-2b2122ee0e0c`.
Previous API Worker version: `bfd28574-34ca-4a2a-a2b6-860136f7c5cf`.
Preserved old `knas` version: `d7bcdeb1-10eb-45ac-96ac-3fd513e7bd32`.

## Verification evidence

- Root `npm.cmd run verify` passed strict types, lint, 83 tests, React production build and Worker production dry run.
- API health/catalogue succeed with valid HTTPS on the custom API. Both approved origins receive their exact CORS header; authorization-header preflight returns 204. An unapproved origin returns 403 and an invalid bearer returns 401. No enquiry submission or additional live rate-limit probe was performed for this preparation.
- Cloudflare metadata comparison confirms the old Worker settings/version and apex attachment are unchanged; the owner's custom API attachment is also unchanged. All existing Worker secret bindings and Pages provider-key settings were retained. Tracking/preview flags remain false and Pages has no Web Analytics tag.
- Browser smoke: **14 passed** with the intended fixture build; the initial real-key build had one fixture expectation mismatch. The real-key production artifact was then restored. Live Pages checks passed **16 direct routes** with apex canonicals, five 320 px routes, custom API requests, CSP/security headers/private guards, zero runtime/CSP errors and no tracking requests. Positive live login/admin/email evidence from the owner's earlier tests remains in the deployment report. New-site authentication and enquiry flows on the apex must be smoke-tested after the approved attachment; the apex currently serves `knas`.
- Product cleanup, analytics investigation, additional rate-limit testing and other improvements are explicitly deferred by the owner. No new feature, database change or paid service was introduced.

## Final switch — execute only after explicit approval

1. In the client's Cloudflare account, export the existing zone from **krishnanarmadaagro.com → DNS → Records → Import and Export**. Save a screenshot of the old apex Custom Domain entry and any matching apex Worker routes. Preserve all email, API and unrelated records. The zone is already active in Cloudflare; keep its registrar/nameservers unchanged. The current API token lacks DNS read/write and zone route access; dashboard actions can use the owner's existing access. A scoped API alternative needs **Zone → DNS → Read/Edit**, and **Zone → Workers Routes → Edit** only if a matching route needs changing.
2. Open **Workers & Pages → knas → Settings → Domains & Routes**. Locate exactly the **Custom Domain** `krishnanarmadaagro.com`. Use its remove/delete action and confirm removal of that attachment only. Retain the Worker, its code and deployments. This begins the cutover window and can temporarily interrupt the apex.
3. Open **Workers & Pages → kns-agro-web → Custom domains → Set up a custom domain**. Enter `krishnanarmadaagro.com`, select **Continue**, review the proposed apex DNS change and confirm activation. The resulting apex CNAME should target `kns-agro-web.pages.dev` (Cloudflare handles apex flattening). If an old website record conflicts, change only that apex website record through this flow. Preserve `api.krishnanarmadaagro.com`, MX/TXT and unrelated records. If a separate old `krishnanarmadaagro.com/*` Worker route exists, remove only that intercepting legacy route during the approved window. See [Pages custom-domain setup](https://developers.cloudflare.com/pages/configuration/custom-domains/).
4. Wait until Pages shows the domain and certificate active, then open `https://krishnanarmadaagro.com` in a fresh browser context. Confirm the new app, canonical apex URLs, products, direct `/products/...`, `/login` and `/admin` routes, custom API health and security headers. Test customer/admin login/logout, verification/recovery callbacks and one labelled real enquiry through Turnstile. Keep tracking disabled. No frontend rebuild is needed merely to attach the already prepared hostname.
5. Keep `knas`, the Pages hostname, custom API and saved versions available for rollback. Leave `www` unchanged; adding or redirecting it would be a separate approved change.

## Rollback the apex to the old site

1. In **krishnanarmadaagro.com → DNS → Records**, locate only the apex CNAME targeting `kns-agro-web.pages.dev` and delete that record. Keep API/email/unrelated records intact.
2. In **Workers & Pages → kns-agro-web → Custom domains**, open the apex entry's menu and choose **Remove domain**. These are Cloudflare's supported [Pages custom-domain removal steps](https://developers.cloudflare.com/pages/configuration/custom-domains/#delete-a-custom-domain).
3. In **Workers & Pages → knas → Settings → Domains & Routes → Add → Custom Domain**, enter `krishnanarmadaagro.com` and confirm. Cloudflare recreates the managed Worker mapping and certificate. An existing Pages CNAME must be removed before creating a Worker Custom Domain. See [Worker Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
4. Restore any saved legacy apex route only if it existed and was removed during cutover. Verify the old HTML site over HTTPS and the retained `knas` version. Keep the new Pages/API resources running at their separate URLs; do not roll back Supabase data or the owner's authentication configuration for this website-routing rollback.

For an application-only regression while keeping Pages on the apex, select the saved previous Pages production deployment from **Deployments → Rollback to this deployment**, or restore a compatible previous API Worker version. Review its URL/CORS configuration before rolling back: the saved initial Pages artifact used the workers.dev API and Pages canonical. Routing rollback to the unchanged old HTML Worker does not require altering the new application's code or secrets.
