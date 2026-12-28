# 1:1 Business Automation Coaching

Public landing page for the coaching offer.

## Pricing

The month is $1,500. Applicants choose to pay in full or in 4 weekly payments of $400. Payment is by Zelle after the application is approved.

## Lead form

The form posts to `/api/lead`. The server forwards that request to the Lyte-X inbound webhook in the `LEAD_ENDPOINT_URL` environment variable, using the same JSON shape the Prestige Financial website uses, labeled as a Coaching Lead from the Coaching landing page. If that variable is empty, or the post fails, the form falls back to email at `prestige.arisma@gmail.com`.

## Local preview

```bash
npm run build
PORT=8000 npm start
```

Set `LEAD_ENDPOINT_URL` to the Lyte-X inbound webhook when you want local submissions to reach the CRM. The page still opens when that variable is unset.
