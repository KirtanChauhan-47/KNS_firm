# Krishna Narmada Agro

Sprint 1 frontend for Krishna Narmada Agro Solutions Pvt. Ltd., an agricultural business in Chhota Udepur, Gujarat. Browse the mushroom catalogue, try wholesale and contact enquiries, and explore customer and administrative previews.

## Start locally

Use Node.js 24 LTS (24.15 or later) and npm. Node.js 22.22.2 and later 22.x versions also satisfy the dependency requirements.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. From **Account**, choose **Fill buyer demo** or **Fill admin demo**, then sign in. The admin opens with zero analytics data. Turn on **Show sample data** to explore fixtures. Preview sessions and changes are cleared on reload or sign-out.

## Verify and build

```sh
npm run verify
npm run format:check
npm run preview
```

`npm run build` produces ordinary static assets in `frontend/dist`. Protected mock workflows are disabled. An intentional preview build requires both preview mode and the flag:

```sh
VITE_ENABLE_PREVIEW=true npm run build:preview
npm run preview
```

Preview enquiries simulate form submission. To contact the company, use the published phone, email or WhatsApp links. The draft privacy notice and terms need company review. Product and facility imagery is illustrative.

## Repository

- `frontend/` contains the React app, service contracts and tests.
- `backend/` and `supabase/` reserve locations for Sprint 2.
- `docs/` describes product scope, design, architecture and preliminary contracts.
- [Sprint 1 handover](docs/specs/sprint-01/handover.md) records verification, limitations and remaining work.

When the catalogue or canonical domain changes, update the static sitemap alongside it. Set optional public Vite variables in `frontend/.env.local` using the root `.env.example` as a reference.
