# AUZsReviews AI plans — setup guide

AUZsReviews has three yearly plans (+ GST). The admin controls which plan each
client is on, and can change it any time: **Admin → Clients → Edit →
AUZsReviews plan → Change plan now**. It applies at once on the client's next
AI use. The same screen shows the current plan and this month's AI usage.

| Plan | Price | What the client gets |
|---|---|---|
| **Without AI** | ₹1,500/year + GST | Simple review system. Template replies, no AI buttons. |
| **Own API** | ₹2,200/year + GST | AI replies with the client's own Gemini key. They pay Google directly. |
| **AUZslab AI** | ₹3,000/year + GST | AI included, direct access, no key setup. 2,000 AI calls/month cap. |

New requests pick a plan on the cart/pricing page; the quote starts at that
plan's price (admin can still edit the price and plan on the quote), and
approving/confirming the order switches the client onto that plan. Existing
clients start on Without AI until the admin changes them. The demo always
runs on AUZslab AI, and nobody can save their own key on the shared demo.

The AI only writes drafts. The owner always approves before anything is sent
or posted. On Without AI, everything still works with plain template drafts.

## Own API plan — steps for the client

1. Open https://aistudio.google.com/apikey and sign in with your Google account.
2. Click **Create API key**, choose or create a Google Cloud project, copy the key.
3. Enable billing on that project (Google Cloud Console → Billing) and set a
   budget alert so there is no surprise bill. AI use is billed by Google to you.
4. In AUZsReviews open **Settings → AI plan**, paste the key, tap **Add API key**.
5. Tap **Test**. "Key works" means AI is ready. If it fails, check the key and
   that billing is enabled, then test again.
6. Only the last 4 characters of the key are ever shown. Use **Replace key** to
   change it or **Remove** to switch AI off. Never share the key in chat.

Your key is stored encrypted on the server and is only used for your business.
Your AI calls do not count against any AUZslab cap.

## AUZslab AI plan — steps for Ashish (server key, one time)

This one server key powers every AUZslab AI client and the demo.

1. Open https://aistudio.google.com/apikey and sign in with your Google account.
2. Click **Create API key**. Choose or create a Google Cloud project (name it
   `auzslab`). Copy the key. Keep it private — never paste it in chat, code, or GitHub.
3. Enable billing on that project: Google Cloud Console → Billing → link a
   payment method. Set a budget alert (for example ₹1,000/month).
4. Put the key on the VPS. The API server reads keys from
   `/root/auzslabs-infra/.env` (docker compose `env_file`):

```bash
cd /root/auzslabs-infra
nano .env
```

Add at the end (paste your real key after `=`):

```text
GEMINI_API_KEY=<your key>
GEMINI_MODEL=gemini-3.1-flash-lite
```

Save (Ctrl+O, Enter, Ctrl+X), then deploy and rebuild the API:

```bash
git pull origin main
bash tools/migrate.sh apply
docker compose up -d --build api
curl -s https://api.auzslab.in/reviews/config
```

The last command must show: `{"ai":true,"provider":"gemini"}`

No extra env var is needed for Own API clients: their keys are encrypted with
a subkey of the existing `JWT_SECRET`.

## Test it

1. Demo: open https://auzsreviews.auzslab.in → Try the demo → Reviews → open
   any review. Pick Warm / Brief / Formal, tap **Write with AI**. A real AI
   draft appears with "AI draft — check before copying."
2. AUZslab AI client: Settings shows **AUZslab AI** and **AI this month: X / 2000**.
3. Own API client: Settings → AI plan shows the saved key's last 4; **Test**
   says "Key works."
4. Without AI client: no AI buttons; **Write reply** gives a template draft.
   Settings shows the plan and how to upgrade.

## Cost (AUZslab AI plan)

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

## Rotate the server key

If the key ever leaks: create a new key in AI Studio, replace
`GEMINI_API_KEY` in `.env`, run `docker compose up -d --build api`, then
delete the old key in AI Studio. Clients on Own API rotate their own key in
Settings → AI plan → Replace key.

## Troubleshooting

- `{"ai":false,...}` — server key missing or empty in `.env`, or API not
  rebuilt. AUZslab AI clients and the demo use templates until it is set.
- Client sees no AI buttons — they are on the Without AI plan. Change it in
  Admin → Clients → Edit → AUZsReviews plan.
- Own API test fails — wrong key, or billing not enabled on their Google
  project. The client fixes it in Settings → AI plan.
- Drafts look like templates ("Draft — personalise it.") — AI call failed,
  monthly cap reached, or no key saved (Own API). Check Settings, then API
  logs: `docker compose logs api --tail 50` (keys are never logged).
- `ai 400` in logs — wrong model name. Keep `GEMINI_MODEL=gemini-3.1-flash-lite`.
- `ai 429` — Google rate limit or billing not enabled on the project.
- Nothing changes on the customer page — that is correct: customer wording
  stays 2-tap; AI only improves the suggested text behind the scenes.
