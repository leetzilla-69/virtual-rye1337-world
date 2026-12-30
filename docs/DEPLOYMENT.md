# Deployment

**Website:** GitHub Pages, from `.github/workflows/pages.yml`, on every push to `main`. It needs a public repository and Settings, Pages, Source set to GitHub Actions.

**Saving and two-player:** Supabase project `aurelia-bay` (Singapore, Free plan), used by `src/cloud.js`. The schema is in `supabase/migrations`.

- Accounts are optional. Without one, a secret world code opens a shared home and a secret player key is you. The browser keeps both. For guests the database stores only hashes; for an email account it also keeps the two codes, so that signing in can restore them.
- Tables are closed to clients. Everything goes through `aurelia_load` and `aurelia_save`, which check the key, the record kind, its size (32 KB) and the four-person limit. The database advisor flags these two as callable without sign-in: that is intended.
- The key in `cloud.js` is the publishable one and is meant to be public.

**AI town:** edge function `town`, model `gemini-3.5-flash-lite`. It needs the secret `GEMINI_API_KEY` (Supabase, Edge Functions, Secrets). Daily limits live in `aurelia_ai_gate`: 80 replies a player, 380 in total, 100 town plans. Google may use free-tier text to improve its products, so the game tells players not to share private details.

**Email accounts:** Supabase Auth, email and password. Keep **Confirm email** on: the admin is recognised by a confirmed address and is then tied to that account. Authentication, URL Configuration, Site URL must be the website address. The built-in mail sender only reaches members of the Supabase team, so other players need a custom SMTP sender.

**Two-step sign-in:** optional, with any authenticator app (`game.strong()` in migration 0009). Somebody who lost both the phone and the setup key can only be let in from the Supabase dashboard, by removing the factor from that user.

**Page protection:** `index.html` carries a Content-Security-Policy. After changing an inline script or a library version, `npm test` prints the new fingerprint to put there.

**Limits of the free plan:** the database pauses after about a week without use and must be resumed from the dashboard. Live movement is held to six updates a second to stay inside the message allowance.

The same files also run as a claude.ai artifact, using its own services.
