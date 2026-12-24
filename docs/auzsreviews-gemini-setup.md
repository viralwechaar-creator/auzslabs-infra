# AUZsReviews Gemini AI — setup guide

Real AI for AUZsReviews: reply drafts (Warm / Brief / Formal), "Ask AI" resolve
suggestions, review analysis (sentiment + topics), and customer review wording.
The AI only writes drafts. The owner always approves before anything is sent
or posted. Without a key, everything still works with plain template drafts.

## 1. Create the Gemini key (5 minutes)

1. Open https://aistudio.google.com/apikey and sign in with your Google account.
2. Click **Create API key**. Choose or create a Google Cloud project (name it
   `auzslab`).
3. Copy the key. Keep it private — never paste it in chat, code, or GitHub.
4. Enable billing on that project: Google Cloud Console → Billing → link a
   payment method. Set a budget alert (for example ₹1,000/month) so you get an
   email before any surprise bill.

## 2. Put the key on the VPS

The API server reads keys from `/root/auzslabs-infra/.env` (docker compose
`env_file`). Add two lines:

```bash
cd /root/auzslabs-infra
nano .env
```

Add at the end (paste your real key after `=`):

```text
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.1-flash-lite
```

Save (Ctrl+O, Enter, Ctrl+X), then rebuild the API:

```bash
git pull origin main
bash tools/migrate.sh apply
docker compose up -d --build api
curl -s https://api.auzslab.in/reviews/config
```

The last command must show: `{"ai":true,"provider":"gemini"}`

## 3. Test it

1. Open https://auzsreviews.auzslab.in → Try the demo → Reviews → open any review.
2. Pick Warm / Brief / Formal, tap **Write with AI**. A real AI draft appears
   with "AI draft — check before copying."
3. On a negative review, tap **Ask AI** — you get resolve steps and a customer
   message draft. Edit, then Send yourself.
4. Settings shows **AI this month: X / 2000**.

## Cost

Model `gemini-3.1-flash-lite` is Google's cheapest current Flash-Lite
($0.25 per million input tokens, $1.50 output, checked 24 Dec 2026).
One AI draft costs about ₹0.05.

- Normal business (100 reviews/month): about **₹15–20/month**
- Busy business (500 reviews/month): about **₹75–100/month**
- Hard cap: 2,000 AI calls per business per month, so the maximum AI cost
  per business is about **₹100/month**. Over the cap, template drafts are
  used automatically — nothing breaks.

To change the cap for one business, an admin updates
`rev_settings.ai_monthly_limit` for that tenant.

## Rotate the key

If the key ever leaks: create a new key in AI Studio, replace
`GEMINI_API_KEY` in `.env`, run `docker compose up -d --build api`, then
delete the old key in AI Studio.

## Troubleshooting

- `{"ai":false,...}` — key missing or empty in `.env`, or API not rebuilt.
  Check the line has no spaces around `=`, then rebuild again.
- Drafts look like templates ("Draft — personalise it.") — AI call failed or
  monthly cap reached. Check Settings usage, then API logs:
  `docker compose logs api --tail 50` (the key itself is never logged).
- `ai 400` in logs — wrong model name. Keep `GEMINI_MODEL=gemini-3.1-flash-lite`.
- `ai 429` — Google rate limit or billing not enabled on the project.
- Nothing changes on the customer page — that is correct: customer wording
  stays 2-tap; AI only improves the suggested text behind the scenes.
