This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Developer portal (`/developers`)

The merchant developer portal: online shops sign up, verify their email, create API keys, add pickup locations, set webhooks, follow their deliveries, try the fee calculator and see what they owe Riderr. The Merchant API guide is served publicly at `/developers/docs`.

- **Code:** pages in `app/developers/`, API client and session in `lib/portal/`, components in `components/portal/`.
- **Separate login:** the portal keeps its own tokens (`riderr_portal_*` in localStorage), so it never mixes with a customer, rider or organization session in the same browser. API keys and webhook signing secrets are shown once and never stored.
- **Backend contract:** `DEVELOPER_PORTAL_API.md` in `riderr-backend`. The docs page renders `content/developers/merchant-api.md`, a copy of the backend's `MERCHANT_API.md`: copy it again when that file changes.
- **CORS:** served from `riderr.ng` or `riderrr.vercel.app`, the portal works as is. If it's deployed on its own address (e.g. `https://developers.riderr.ng`), set `DEVELOPER_PORTAL_URL` to that address on the backend (Render) and redeploy.

| Env var | Default | Used for |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://backapi.riderr.ng/api` | The preferred backend. The site fails over to the other servers in `lib/api-base.ts` (and `GET /api/servers`) when it is down. An `http://` value, e.g. localhost, turns failover off |
| `NEXT_PUBLIC_PORTAL_PAYMENT_DETAILS` | (none) | Riderr's bank details, shown on the Billing screen. Line breaks are kept |

To try it without signing up, ask a backend developer for the demo merchant (`npm run seed-demo-merchant` in `riderr-backend`).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
