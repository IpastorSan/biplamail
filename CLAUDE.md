# Biplamail

Newsletter SaaS (a Mailchimp alternative), forked from MailCheap (github.com/marclou/mailcheap, AGPL-3.0). Read `AGENTS.md` first: it is upstream's architecture guide and its rules still apply. This file covers only what Biplamail does differently.

## Fork rules
- The `upstream` remote is marclou/mailcheap. Merge it in from time to time and keep our changes small and grouped, so merges stay manageable.
- The repo is public under the AGPL. Landing, pricing and legal pages live in the private `lib/marketing/` module (through `lib/site-extensions.js`), never in this repo.
- `node scripts/marketing.mjs link|unlink|status|watch` copies that module in from `../biplamail-marketing` (or `$BIPLAMAIL_MARKETING_DIR`) to `lib/marketing/`, `components/marketing/` and `app/(site)/(marketing)/`, which git ignores; never commit them.
- Its landing page shows at `/` only with `BIPLAMAIL_CLOUD=true`: a self-hosted server sends `/` to sign-in and answers 404 for the module's pages. Run the checks both linked and unlinked when touching the site extensions.
- Sending goes through Amazon SES (`EMAIL_PROVIDER=ses`). Resend carries only the platform's own emails.

## Language
- The UI defaults to Castilian Spanish (`es`), with English (`en`) as the second language. Every user-facing string is a translation key in `messages/<locale>/<namespace>.json` (`getT`/`useT` in `lib/i18n`), never hard-coded. Spanish copy follows `messages/STYLE.md`.
- Spanish copy addresses the reader as tú and uses Spain vocabulary. Common English terms stay in English: Newsletter, email, dashboard.
- Code, comments, commits and docs are in English.

## Checks
- `MONGOD_PATH=~/.local/opt/mongodb/bin/mongod npm test`, then `npm run lint` and `npm run build`.
