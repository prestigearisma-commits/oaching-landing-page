# 1:1 Business Automation Coaching

Public landing page for the coaching offer.

## Pricing

The month is $1,500. Applicants choose to pay in full or in 4 weekly payments of $400. Payment is by Zelle after the application is approved.

## Lead form

The form posts to `/api/lead`. The server sends the application to the owner's email through FormSubmit and also posts the same Coaching Lead JSON to the Lyte-X inbound webhook. The webhook URL comes from `LEAD_ENDPOINT_URL` when that variable is set, and otherwise from the site's default webhook. The application counts as sent if either delivery succeeds. If both fail, the page asks the applicant to try again or call or text (313) 910-8454.

## Local preview

```bash
npm run build
PORT=8000 npm start
```

Set `LEAD_ENDPOINT_URL` to override the default Lyte-X inbound webhook. Set `FORMSUBMIT_URL` to override the FormSubmit address. The page still opens when those variables are unset.
