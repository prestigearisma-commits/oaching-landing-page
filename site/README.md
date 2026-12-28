# 1:1 Business Automation Coaching

Public landing page for the coaching offer.

## Payment URLs

Open `public/config.js`. Paste the Stripe Payment Links into:

- `PAY_IN_FULL_URL` — pay in full ($1,500), also used by the Klarna / Affirm option
- `WEEKLY_URL` — 4 weekly payments of $400

Leave a value empty to keep the email fallback to `prestige.arisma@gmail.com`.

## Lead form

The form posts to `/api/lead`. The server forwards that request to the Lyte-X inbound webhook in the `LEAD_ENDPOINT_URL` environment variable, using the same JSON shape the Prestige Financial website uses, labeled as a Coaching Lead from the Coaching landing page. If that variable is empty, or the post fails, the form falls back to email at `prestige.arisma@gmail.com`.

## Local preview

```bash
npm run build
PORT=8000 npm start
```

Set `LEAD_ENDPOINT_URL` to the Lyte-X inbound webhook when you want local submissions to reach the CRM. The page still opens when that variable is unset.
