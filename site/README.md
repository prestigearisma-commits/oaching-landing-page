# 1:1 Business Automation Coaching

Public landing page for the coaching offer.

## Pricing

The regular price is $1,500, or 4 weekly payments of $400. The New Year's sale is $1,127, or 4 weekly payments of $281.75, through Jan 5, 2027 at 11:59 PM America/Detroit. After that the page switches back to regular pricing on its own. Payment is by Zelle after the application is approved.

## Lead form

On submit, the page posts the application to FormSubmit at `https://formsubmit.co/ajax/prestige.arisma@gmail.com` and also posts the Coaching Lead JSON to `/api/lead`. The server forwards that lead to the Lyte-X inbound webhook. The webhook URL comes from `LEAD_ENDPOINT_URL` when that variable is set, and otherwise from the site's default webhook. The application counts as sent if either delivery succeeds. If both fail, the page asks the applicant to try again or call or text (313) 910-8454.

## Local preview

```bash
npm run build
PORT=8000 npm start
```

Set `LEAD_ENDPOINT_URL` to override the default Lyte-X inbound webhook. The page still opens when that variable is unset.
