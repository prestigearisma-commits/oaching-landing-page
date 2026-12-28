# 1:1 Business Automation Coaching

Public landing page for the coaching offer.

## Pricing

The regular price is $1,300, or 4 weekly payments of $325. The New Year's sale is $1,127, or 4 weekly payments of $281.75, through Jan 5, 2027 at 11:59 PM America/Detroit. After that the page switches back to regular pricing on its own. Payment is by Zelle after the application is approved.

## Lead form

On submit, the page posts the application to FormSubmit at `https://formsubmit.co/ajax/prestige.arisma@gmail.com` and also posts the Coaching Lead JSON to `/api/lead`. The server forwards that lead to the Lyte-X inbound webhook named by `LEAD_ENDPOINT_URL`. The webhook URL is not stored in the site files. If that variable is unset, the server does not forward the lead. The application counts as sent if either delivery succeeds. If both fail, the page asks the applicant to try again or call or text (313) 910-8454.

## Local preview

```bash
npm run build
PORT=8000 npm start
```

Set `LEAD_ENDPOINT_URL` to the Lyte-X inbound webhook. The page still opens when that variable is unset.
