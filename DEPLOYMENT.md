# Deployment Guide (Vercel)

Production architecture: **Vercel frontend + Vercel API routes + one Gemini key in env vars.**
The browser is UI only — all model calls happen server-side in `/api/*` functions.

## One-time setup

1. Push the repo to GitHub and import it into Vercel (framework preset: Vite — `vercel.json` already pins this).
2. In **Vercel → Project → Settings → Environment Variables**, add:

   | Variable | Required | Purpose |
   |---|---|---|
   | `GEMINI_API_KEY` | Yes | Single production AI key (Google AI Studio) |
   | `RAZORPAY_KEY_ID` | No | Payments; upgrade flow returns 503 gracefully if unset |
   | `RAZORPAY_KEY_SECRET` | No | Payments |

3. Deploy. That's it — `vercel.json` sets `maxDuration: 60` for the AI functions so long model responses don't get cut off at the default 10s.

## Local development

```bash
npm install
npx vercel dev --listen 3000   # serves the /api functions on :3000
npm run dev                    # vite proxies /api → :3000
```

Or run everything through `vercel dev` alone. Put keys in `.env` locally (see `.env.example`); never commit it.

## Reliability features (already built in)

- **Server-side keys only** — no user-provided keys, no keys in the browser bundle.
- **Single provider** — Gemini (`gemini-2.5-flash`) via `GEMINI_API_KEY`; the NVIDIA fallback path was removed.
- **Retries + timeouts** — every model call gets 3 attempts with exponential backoff, 45s per-attempt timeout (`api/_shared.js`).
- **Rate limiting** — 10 requests/min per IP per function, returns `429` + `Retry-After` (in-memory per warm instance).
- **Input caps** — resume text capped at 30k chars, job description at 15k, so one request can't burn quota.
- **Friendly errors** — provider errors are mapped to safe user-facing messages (429/503/504/502); raw provider messages never leak to the UI.
- **Hard demo fallback** — if the API is unreachable or errors, `useAnalysis` falls back to demo data so the app never fully breaks.
- **Client timeouts** — frontend aborts requests after 90s instead of spinning forever.
- **No localhost dependencies** — payment order creation moved to `api/create-order.js` (relative URL, env-gated).

## Monitoring

- **Vercel → Project → Logs**: every failed AI call logs `[api/<route>] failed: <reason>`; retry attempts log `[api] <label> attempt N/3 failed`.
- Recommended: enable **Vercel Log Drains** or a free [Axiom](https://axiom.co)/[Logtail] integration and set an alert on the string `failed:` so silent failures surface.
- Watch Gemini quota in [Google AI Studio](https://aistudio.google.com/) — the 429 mapping means users see "busy, try again" rather than a broken app when quota runs out.

## Legacy `server/` directory

`server/server.js` (Express + NVIDIA NIM + PM2) is the old localhost backend. It is **not used** by the Vercel deployment and is kept only for reference. If you want the "stronger" path later (Render/Fly/Railway backend with queues), start from `api/_shared.js`, not from this file.

## ⚠️ Security note

A Razorpay test key secret was previously hardcoded in `server/server.js` and exists in git history. **Rotate it in the Razorpay dashboard** even though it was a test key.
