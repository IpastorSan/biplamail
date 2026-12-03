# Merging upstream MailCheap

`upstream` is github.com/marclou/mailcheap. Biplamail renames MailCheap everywhere with `scripts/rebrand.mjs`, so
merge a *rebranded* copy of upstream, never upstream as it is: then the renamed lines match ours and only real
changes conflict.

```bash
git fetch upstream
git switch -c upstream-sync upstream/main
node scripts/rebrand.mjs                # same renames as ours
git commit -am "chore: rebrand upstream $(git rev-parse --short upstream/main)"
git switch main && git merge upstream-sync
```

The script won't exist on a fresh upstream checkout: copy it in first with
`git show main:scripts/rebrand.mjs > scripts/rebrand.mjs`, and leave it out of the commit.

Expected conflicts, and which side wins:
- `tests/link-signatures.test.mjs`: keep ours. Link signing keys derive from the name, so our expected signatures differ.
- Theme and logo files (`app/globals.css`, `components/LogoBiplamail.jsx`, `lib/themes.js` preset `biplamail`): keep
  ours, then bring over upstream's other changes by hand.
- Translated strings: once a component reads its text from `messages/`, keep our structure and copy upstream's new
  English text into `messages/en.json`, with its Spanish in `messages/es.json`.

Then run `npm test`, `npm run lint` and `npm run build`. `node scripts/rebrand.mjs --check` should report no changes.
