# Rizzi 1:1 Business Automation Coaching

Public landing page for Coach Rizzi (Arisma Johnson).

## Payment URLs

Open `config.js` at the top of the project. Paste the Stripe Payment Links into:

- `PAY_IN_FULL_URL` — pay in full ($1,500), also used by the Klarna / Affirm option
- `WEEKLY_URL` — 4 weekly payments of $400

Leave a value empty to keep the email fallback to `prestige.arisma@gmail.com`.

## Local preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```
