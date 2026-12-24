# AUZsReviews — Google Business Profile setup

One AUZslab Google project is approved once. After that, every client just taps
**Connect Google**, logs in with their own Google account, and picks their
location. No per-client API verification.

What connect gives: Google reviews sync into AUZsReviews, owner replies post
directly to Google, rating/count stay live.
What it never gives: posting a customer's review for them. Google forbids
that — the customer flow stays copy text + open Google + paste + post.

## Ashish — one-time steps

1. Google Cloud Console → create/select the **AUZslab** project.
2. Enable APIs: **My Business Account Management API**,
   **My Business Business Information API**, and the **Google My Business API**
   (reviews/replies, v4).
3. OAuth consent screen: External, app name AUZslab, support email, scope
   `https://www.googleapis.com/auth/business.manage`. Publish the app.
4. Request Business Profile API access (one time, for the project):
   https://developers.google.com/my-business/content/prereqs — follow
   "Request access to the API" and submit the form. Until Google approves,
   Connect can fail with a 403/approval message in AUZsReviews; the review
   link flow keeps working.
5. Credentials → OAuth client ID (Web application). Authorized redirect URI,
   exact:
   `https://api.auzslab.in/reviews/google/callback`
6. On the VPS, add to `/root/auzslabs-infra/.env` (never in chat/code):
   `GOOGLE_BP_CLIENT_ID=...`
   `GOOGLE_BP_CLIENT_SECRET=...`
   Then: `docker compose up -d --build api`
7. Test: AUZsReviews demo/own account → Google → Connect with Google →
   login → pick location → Check now. Reviews should appear in the inbox.

## Client steps

1. AUZsReviews → Set up (or Settings / Get reviews) → **Connect Google**.
2. Login with the Google account that manages the business profile, allow access.
3. Pick the location (single-location businesses link automatically and the
   Google review link fills itself).
4. Done. New reviews arrive by themselves; reply from AUZsReviews.

## Status meanings

- **Not connected** — tap Connect Google.
- **Connected · location name** — syncing; replies post to Google.
- **Sync error: ...** — read the reason. 403/approval = AUZslab API access
  not approved yet. Access removed = client revoked Google access; reconnect.
- Disconnect keeps reviews already in AUZsReviews.
