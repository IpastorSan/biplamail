// The dashboard's words for the English that lib/ helpers return and the API answers with as it is: each message, or a
// pattern of one, with its errors.<key> in messages/<locale>/errors.json and the values it takes from the message.
// tests/i18n-errors.test.mjs checks each against the helper that writes it.

const COUNT = "([\\d,]+)";

function count(value) {
	return Number(value.replaceAll(",", ""));
}

// lib/content-warnings.js: a link, by the words it's on or as "A link", maybe in an HTML block.
const LINK = "(?:The link on “(.+?)”|A link)( in an HTML block)?";
const REMOVED_REASONS = {
	"style each element inline": "style",
	"emails can't run code": "code",
	"emails can't hold forms": "forms",
	"emails can't show it, so link to it instead": "other",
};
const FORMATTING_KINDS = {
	"shows as text: HTML goes in an HTML block": "html",
	"shows as text: add the link to the words instead": "link",
	"shows its asterisks: make the words bold instead": "bold",
	"shows its #: make the line a heading instead": "heading",
};

// lib/domain-dns-rules.js getDnsProblemMessage: the records it names, "signature (DKIM) and return path", one or more.
const DNS_PURPOSES = { "signature (DKIM)": "dkim", "return path": "mailFrom", DNS: "other" };
const DNS_RECORDS = "(\\S+)'s (.+?) records?";
const CHECK_NOW = "( Then click Check now on the Domains page\\.)?";

function dnsValues([domain, names, verb, checkNow]) {
	const isPlural = ["are", "don't", "aren't"].includes(verb);
	return { domain, names, count: isPlural ? 2 : 1, checkNow: checkNow ? "yes" : "no" };
}

function withDnsNames(values, t) {
	const names = values.names.split(" and ").map((name) => t(`dns.purposes.${DNS_PURPOSES[name] ?? "other"}`));
	return { ...values, names: names.reduce((first, second) => t("dns.and", { first, second })) };
}

const CONTACT_STATUSES = ["active", "dormant", "pending", "unsubscribed", "bounced", "complained"];

function withStatusWords(values, t) {
	return { ...values, from: t(`contactStatuses.${values.from}`), to: t(`contactStatuses.${values.to}`) };
}

function link([text, inBlock, ...rest], names = []) {
	return { text: text ?? "", hasText: text === undefined ? "no" : "yes", inBlock: inBlock ? "yes" : "no", ...Object.fromEntries(names.map((name, index) => [name, rest[index]])) };
}

const MESSAGES = [
	// lib/content-warnings.js
	[/^(\{\{.+?\}\}) goes out as written: only \{\{first_name\}\} and your contact fields are filled in$/, "warnings.mergeTagAsWritten", ([tag]) => ({ tag, firstName: "{{first_name}}" })],
	[/^(\{\{.+?\}\}) leaves a gap for readers with no (.+): add \| and a word inside the braces$/, "warnings.mergeTagGap", ([tag, name]) => ({ tag, name, isFirstName: name === "first name" ? "yes" : "no" })],
	[new RegExp(`^${LINK} has no address$`), "warnings.linkMissing", (values) => link(values)],
	[new RegExp(`^${LINK} goes to “(.+)”, which isn't a working address$`), "warnings.linkInvalid", (values) => link(values, ["href"])],
	[
		new RegExp(`^${LINK} goes to “(.+)”, which needs the full address, starting with https://$`),
		"warnings.linkPartial",
		(values) => link(values, ["href"]),
	],
	[new RegExp(`^${LINK} opens a file on your computer, which readers can't open$`), "warnings.linkFile", (values) => link(values)],
	[new RegExp(`^${LINK} goes to (\\S+), which only opens on your own computer or network$`), "warnings.linkLocal", (values) => link(values, ["host"])],
	[new RegExp(`^${LINK} goes to (\\S+), a placeholder address$`), "warnings.linkPlaceholder", (values) => link(values, ["host"])],
	[
		new RegExp(`^${LINK} opens (\\S+): spam filters distrust a link that shows one site and opens another$`),
		"warnings.linkMismatch",
		(values) => link(values, ["host"]),
	],
	[/^A link to “(.+)”( in an HTML block)? has no text, so readers can't see it$/, "warnings.linkNoText", ([href, inBlock]) => ({ href, inBlock: inBlock ? "yes" : "no" })],
	["An HTML block has a comment that's never closed with -->", "warnings.blockComment"],
	[/^A quote in an HTML block's (<[\w-]+>) is never closed$/, "warnings.blockQuote", ([tag]) => ({ tag })],
	[/^An HTML block's (<[\w-]+>) is missing its closing >$/, "warnings.blockCut", ([tag]) => ({ tag })],
	[/^An HTML block closes (<\/[\w-]+>) without opening it$/, "warnings.blockStray", ([tag]) => ({ tag })],
	[/^An HTML block closes (<\/[\w-]+>) while (<[\w-]+>) is still open$/, "warnings.blockCrossed", ([tag, inner]) => ({ tag, inner })],
	[/^An HTML block never closes (<[\w-]+>), so what follows can end up inside it$/, "warnings.blockUnclosed", ([tag]) => ({ tag })],
	[
		new RegExp(`^An HTML block's (<[\\w-]+>) is removed: (${Object.keys(REMOVED_REASONS).join("|")})$`),
		"warnings.blockRemoved",
		([tag, reason]) => ({ tag, reason: REMOVED_REASONS[reason] }),
	],
	["A picture in an HTML block is removed: its address has to start with https://", "warnings.blockImage"],
	["An HTML block shows nothing once it's cleaned", "warnings.blockEmpty"],
	[/^Your issue still says “(.+)”$/, "warnings.placeholder", ([text]) => ({ text })],
	[
		new RegExp(`^“(.+)” (${Object.keys(FORMATTING_KINDS).join("|").replace(/[#*]/g, "\\$&")})$`),
		"warnings.formatting",
		([text, advice]) => ({ text, kind: FORMATTING_KINDS[advice] }),
	],
	// lib/sending-rules.js, lib/presend-checks.js, lib/author-rules.js, lib/segments.js, lib/sections.js, lib/buttons.js
	["Choose an author for this issue", "send.authorNeeded"],
	["Its segment was deleted: pick who gets it", "send.segmentDeleted"],
	["Add a from email to the newsletter", "send.fromEmail"],
	["Add a postal address to the newsletter", "send.postalAddress"],
	["Add a subject", "send.subject"],
	["Add content", "send.content"],
	["Add text and a link to each button", "send.buttons"],
	["Turn on the newsletter's website to publish on it", "web.turnOn"],
	["A section's readers can't be read: pick who sees it", "sections.unreadable"],
	["A section's segment was deleted: pick who sees it", "sections.segmentDeleted"],
	[/^The email is (\d+) KB\. Gmail clips emails over 100 KB\.$/, "send.tooBig", ([size]) => ({ size: Number(size) })],
	[/^The content is (\d+) KB\. The limit is (\d+) KB\.$/, "send.contentTooBig", ([size, limit]) => ({ size: Number(size), limit: Number(limit) })],
	// lib/actions/campaigns.js, by the campaign's status
	["This campaign is paused: resume it instead", "campaigns.paused"],
	["This campaign was already sent: send it to more contacts instead", "campaigns.alreadySent"],
	["Only drafts can be edited", "campaigns.draftsOnlyEdit"],
	["Only drafts can be deleted", "campaigns.draftsOnlyDelete"],
	["Wait until the current step has gone out", "campaigns.waitStep"],
	["Only sent campaigns can go to more contacts", "campaigns.sentOnly"],
	// lib/account-state.js; with the support chat's address, as the API says it, it stays as it is.
	[
		/^This account is blocked(?:: (.+))?\. (Chat with us to unblock it|An admin can unblock it on the admin page)\.$/,
		"account.blocked",
		([reason, hint]) => ({ reason: reason ?? "", hasReason: reason ? "yes" : "no", isCloud: hint.startsWith("Chat") ? "yes" : "no" }),
	],
	["Pick a plan to send", "plan.toSend"],
	[
		new RegExp(`^You have ${COUNT} subscribers and your plan allows ${COUNT}\\. Upgrade to send\\.$`),
		"plan.subscribersOver",
		([contacts, allowed]) => ({ contacts: count(contacts), allowed: count(allowed) }),
	],
	[
		new RegExp(`^This send needs ${COUNT} emails and your plan has ${COUNT} left this month\\. Upgrade to send\\.$`),
		"plan.emailsOver",
		([needed, left]) => ({ needed: count(needed), left: count(left) }),
	],
	// lib/sender-rules.js
	[/^The shared address for this newsletter is (\S+)$/, "sender.sharedAddress", ([address]) => ({ address })],
	["Add an author to the newsletter: replies go to their email", "sender.authorForReplies"],
	[/^(\S+) is still being set up\. Try again in a few minutes\.$/, "sender.settingUp", ([address]) => ({ address })],
	[
		/^(\S+) isn't one of your domains\. Add it on the Domains page or use the shared address\.$/,
		"sender.notYourDomain",
		([domain]) => ({ domain }),
	],
	[/^(\S+) isn't verified yet\. Add its DNS records on the Domains page\.$/, "sender.notVerified", ([domain]) => ({ domain })],
	[/^Use (\S+), the shared address for this slug$/, "sender.useShared", ([address]) => ({ address })],
	[/^Add (\S+) on the Domains page first, or use (\S+)$/, "sender.addDomainOrShared", ([domain, address]) => ({ domain, address })],
	[/^Add (\S+) on the Domains page first$/, "sender.addDomain", ([domain]) => ({ domain })],
	["Enter a domain like example.com", "domains.format"],
	["This domain can't be added", "domains.reserved"],
	// lib/domains.js
	["Domain not found", "notFound.domain"],
	[/^(\S+) is already added$/, "domains.alreadyAdded", ([domain]) => ({ domain })],
	[/^(\S+) is used by another Biplamail account$/, "domains.otherAccount", ([domain]) => ({ domain })],
	[
		/^A campaign is sending or scheduled from (\S+)\. Wait until it's sent or cancel it first\.$/,
		"domains.inUse",
		([domain]) => ({ domain }),
	],
	// lib/contacts.js getSignupProblem, lib/import-checks.js, lib/global-suppressions.js, lib/actions/contacts.js
	[/^Did you mean (\S+)\?$/, "signup.typo", ([suggestion]) => ({ suggestion })],
	["This address can't be added", "signup.cantAdd"],
	["This address can't receive email", "signup.undeliverable"],
	["This email's domain can't receive email", "signup.noMail"],
	["Too many signups, try again later", "signup.tooMany"],
	["Too many signups from this visitor, try again later", "signup.tooManyVisitor"],
	// lib/upload-image.js, in the browser
	["Use a PNG, JPEG, GIF or WebP image", "uploads.imageType"],
	["Upload failed, try again", "uploads.failed"],
	["Couldn't load your images", "uploads.loadFailed"],
	// lib/author-rules.js
	["Add their name", "authors.name"],
	[/^(\d+) characters at most$/, "authors.nameLength", ([max]) => ({ max: Number(max) })],
	["No braces or angle brackets", "authors.nameSymbols"],
	["Add a valid email address", "authors.email"],
	["Use an https:// image URL", "authors.image"],
	// lib/contact-fields.js
	["Name the field", "fields.name"],
	["Use letters or digits in the name", "fields.letters"],
	[/^"(.+)" is already a contact property$/, "fields.reserved", ([name]) => ({ name })],
	[/^There's already a field called "(.+)"$/, "fields.taken", ([name]) => ({ name })],
	[/^(\d+) fields at most$/, "fields.tooMany", ([max]) => ({ max: Number(max) })],
	// lib/newsletter-settings.js, lib/newsletters.js, lib/actions/newsletters.js
	["Name is required", "newsletters.name"],
	["Slug can only use lowercase letters, numbers and dashes", "newsletters.slugFormat"],
	[/^(\S+) is reserved for Biplamail, pick another slug$/, "newsletters.slugReserved", ([slug]) => ({ slug })],
	["This slug is already used", "newsletters.slugTaken"],
	["Image must be an https:// link or a path like /logos/name.webp", "newsletters.image"],
	["From email is invalid", "newsletters.fromEmail"],
	["Reply-to email is invalid", "newsletters.replyTo"],
	[/^Keep the description under (\d+) characters$/, "newsletters.description", ([max]) => ({ max: Number(max) })],
	[/^Keep the author bio under (\d+) characters$/, "newsletters.authorBio", ([max]) => ({ max: Number(max) })],
	["Author photo must be an https:// link or a path like /authors/name.jpg", "newsletters.authorPhoto"],
	[/^Ignored issues should be a whole number from (\d+) to (\d+)$/, "newsletters.cleanupIssues", ([min, max]) => ({ min: Number(min), max: Number(max) })],
	[/^Quiet days should be a whole number from (\d+) to (\d+)$/, "newsletters.cleanupDays", ([min, max]) => ({ min: Number(min), max: Number(max) })],
	["Welcome email needs a subject and content", "newsletters.welcome"],
	[/^An account has up to (\d+) newsletters$/, "newsletters.tooMany", ([max]) => ({ max: Number(max) })],
	// lib/domain-dns-rules.js getDnsProblemMessage, and lib/sender-rules.js with what to do then
	[
		new RegExp(`^${DNS_RECORDS} (is|are) behind a proxy, which hides (?:it|them) from inboxes\\. On Cloudflare, set (?:it|them) to DNS only\\.${CHECK_NOW}$`),
		"dns.proxied",
		dnsValues,
		withDnsNames,
	],
	[new RegExp(`^${DNS_RECORDS} (doesn't|don't) match the Domains page\\. Copy (?:it|them) again from there\\.${CHECK_NOW}$`), "dns.different", dnsValues, withDnsNames],
	[new RegExp(`^${DNS_RECORDS} (isn't|aren't) in its DNS anymore\\. Add (?:it|them) back\\.${CHECK_NOW}$`), "dns.missing", dnsValues, withDnsNames],
	// lib/contact-status.js, lib/contacts.js changeContactStatus
	["Their address bounced, so their status can't change", "statusChange.bounced"],
	["They marked an email as spam, so their status can't change", "statusChange.complained"],
	["Their domain can't receive email, so they stay stopped until it can", "statusChange.noMailServer"],
	["Their domain is a known spam domain, so their status can't change", "statusChange.spamDomain"],
	["Someone who unsubscribed can only be resubscribed", "statusChange.resubscribeOnly"],
	[
		new RegExp(`^A (${CONTACT_STATUSES.join("|")}) contact can't become (${CONTACT_STATUSES.join("|")})$`),
		"statusChange.notAllowed",
		([from, to]) => ({ from, to }),
		withStatusWords,
	],
	["consent must be true: only resubscribe someone who asked to get your emails again", "statusChange.consentResubscribe"],
	["consent must be true: only make a pending contact active if they asked to get your emails", "statusChange.consentPending"],
	["Their address bounced, so it can't be emailed again", "statusChange.suppressedBounce"],
	["They marked an email as spam, so they can't be emailed again", "statusChange.suppressedComplaint"],
	["The email provider refused this address, so it can't be emailed again", "statusChange.suppressedProvider"],
	["This address is on your account's do-not-email list", "statusChange.suppressedManual"],
	// lib/contact-import.js, lib/import-jobs.js: an import refused, stopped, or one address it can't bring back
	["Newsletter not found", "notFound.newsletter"],
	["Import not found", "notFound.import"],
	["Confirm that these people agreed to receive your emails", "contacts.consentMany"],
	[new RegExp(`^An import takes ${COUNT} rows at most$`), "imports.tooManyRows", ([max]) => ({ max: count(max) })],
	["No rows", "imports.noRows"],
	[/^(\d+) rows at most per request$/, "imports.tooManyPerRequest", ([max]) => ({ max: Number(max) })],
	["This import stopped: start a new one", "imports.stopped"],
	["The account is gone", "imports.accountGone"],
	["Part of the file couldn't be imported", "imports.partFailed"],
	["The upload stopped before the end of the file", "imports.uploadStopped"],
	["This import didn't leave this address out", "imports.notLeftOut"],
	["Only role addresses and throwaway inboxes can be brought back", "imports.cantBringBack"],
	["This address unsubscribed, bounced or complained before", "imports.suppressed"],
	// lib/team.js, on top of the signup check
	[/^Only the emails this server allows can sign in: add (\S+) to ALLOWED_EMAILS first$/, "team.notAllowed", ([email]) => ({ email })],
	["Throwaway inboxes can't join a team", "team.throwaway"],
	// lib/actions/newsletters.js getSignupEmailsProblem
	[
		"Double opt-in is on, and new subscribers get the confirmation email instead of the welcome email. Send requireConfirmation: false with welcome.enabled: true to switch to the welcome email.",
		"newsletters.welcomeWithDoubleOptIn",
	],
	[
		"The welcome email is on. With double opt-in, new subscribers get the confirmation email instead: send welcome.enabled: false with requireConfirmation: true to switch.",
		"newsletters.doubleOptInWithWelcome",
	],
	// lib/confirmation-content.js, lib/last-chance-content.js
	["Confirmation email needs a subject", "newsletters.confirmationSubject"],
	[
		/^Confirmation email needs its button: a link to (\{\{\w+\}\}), which becomes each subscriber's own link$/,
		"newsletters.confirmationButton",
		([placeholder]) => ({ placeholder }),
	],
	["Last-chance email needs a subject", "newsletters.lastChanceSubject"],
	[/^Last-chance email needs its button: a link to (\{\{\w+\}\}), which keeps each contact who clicks it$/, "newsletters.lastChanceButton", ([placeholder]) => ({ placeholder })],
	// lib/signup-form.js
	[
		/^The form's layout is (.+)$/,
		"signupForm.layout",
		([layouts]) => ({ layouts }),
		(values, t) => ({ layouts: values.layouts.split(" or ").reduce((first, second) => t("signupForm.or", { first, second })) }),
	],
	[/^Keep the headline under (\d+) characters$/, "signupForm.headline", ([max]) => ({ max: Number(max) })],
	[/^Keep the text under the headline under (\d+) characters$/, "signupForm.subheadline", ([max]) => ({ max: Number(max) })],
	[/^Keep the button under (\d+) characters$/, "signupForm.button", ([max]) => ({ max: Number(max) })],
	[/^Keep the placeholder under (\d+) characters$/, "signupForm.placeholder", ([max]) => ({ max: Number(max) })],
	[/^List (\d+) sites at most$/, "signupForm.sites", ([max]) => ({ max: Number(max) })],
	[/^(.+) isn't a site's address\. Use one like example\.com$/, "signupForm.site", ([site]) => ({ site })],
	// lib/social.js
	[/^(\S+) is not an https:\/\/ link$/, "social.link", ([link]) => ({ link })],
	[/^Add at most (\d+) social links$/, "social.tooMany", ([max]) => ({ max: Number(max) })],
	// lib/website-analytics.js
	[
		"Google Analytics takes a GA4 measurement ID, which starts with G-. UA- IDs are Universal Analytics', which no longer collects data",
		"analytics.universal",
	],
	["That's a Tag Manager container ID: paste it under Tag Manager", "analytics.tagManagerId"],
	["Google Analytics takes a measurement ID, which starts with G-", "analytics.googleAnalytics"],
	["That's a Google Analytics measurement ID: paste it under Google Analytics", "analytics.googleAnalyticsId"],
	["Tag Manager takes a container ID, which starts with GTM-", "analytics.tagManager"],
	["The Meta pixel takes its pixel ID, the 15 or 16 digits under its name in Events Manager", "analytics.metaPixel"],
	// lib/website-code.js, lib/website-code-check.js
	[/^Custom code, line (\d+): (.+)$/, "customCode.line", ([line, message]) => ({ line: Number(line), message }), (values, t) => ({ ...values, message: translateMessage(t, values.message) })],
	["text outside a tag. Put JavaScript between <script> and </script>.", "customCode.textOutside", () => ({ open: "<script>", close: "</script>" })],
	["paste only the code the tool gives you, not a whole page.", "customCode.wholePage"],
	["leave out <head>: custom code already goes in the head of your pages.", "customCode.head", () => ({ tag: "<head>" })],
	["leave out <body>: code a tool says to put in the body works here too.", "customCode.body", () => ({ tag: "<body>" })],
	["leave out <base>: it would change where every link on your website goes.", "customCode.base", () => ({ tag: "<base>" })],
	[
		"meta tags are read before custom code runs, so this one would do nothing. To verify your domain for a tool, use the DNS record it offers instead.",
		"customCode.meta",
	],
	["this comment isn't closed. End it with -->.", "customCode.comment"],
	[/^the (<\/?[\w-]+>) tag isn't finished\. End it with >\.$/, "customCode.unfinished", ([tag]) => ({ tag })],
	[/^a quote in the (<[\w-]+>) tag isn't closed\.$/, "customCode.quote", ([tag]) => ({ tag })],
	[/^(<\/[\w-]+>) closes a tag that isn't open\.$/, "customCode.stray", ([tag]) => ({ tag })],
	[/^custom code takes up to (\d+) tags\.$/, "customCode.tooManyTags", ([max]) => ({ max: Number(max) })],
	[/^end the (<[\w-]+>) tag with (<\/[\w-]+>), not \/>\.$/, "customCode.selfClosing", ([tag, close]) => ({ tag, close })],
	[/^the (<[\w-]+>) tag isn't closed\. Add (<\/[\w-]+>) at its end\.$/, "customCode.unclosed", ([tag, close]) => ({ tag, close })],
	[
		/^custom code takes <script>, <style>, <link> and <noscript> tags, not (<[\w-]+>)\.$/,
		"customCode.otherTag",
		([tag]) => ({ tag, script: "<script>", style: "<style>", link: "<link>", noscript: "<noscript>" }),
	],
	[/^(on[a-z]+) doesn't run on your website\. Put its code in a <script> tag\.$/, "customCode.handler", ([handler]) => ({ handler, script: "<script>" })],
	["this <link> needs an href that starts with https://.", "customCode.linkHref", () => ({ tag: "<link>" })],
	["use https:// for this address: browsers block http:// scripts and styles on your website.", "customCode.http"],
	[/^the (src|href) should be a web address that starts with https:\/\/\.$/, "customCode.url", ([attribute]) => ({ attribute })],
	["browsers skip the code inside a <script> that has a src. Put it in a <script> of its own.", "customCode.srcAndCode", () => ({ script: "<script>" })],
	[
		/^that's (Google Analytics|Tag Manager|Meta pixel) code\. Paste it under \1 instead, where it also gets an event for each signup\.$/,
		"customCode.toolCode",
		([tool]) => ({ tool }),
	],
	["this JSON-LD isn't valid JSON. Check its commas, quotes and brackets.", "customCode.jsonLd"],
	["this script uses document.write, which would erase your website's page. Use the tool's async code instead.", "customCode.documentWrite"],
	["this script nests too deeply for browsers to read.", "customCode.tooDeep"],
	["this script has curly quotes (“ ”), which JavaScript doesn't read. Type straight quotes (\") instead.", "customCode.curlyQuotes"],
	["this script ends too early: a } or a ) is missing.", "customCode.endsEarly"],
	[/^this script has a JavaScript error: (.+)\.$/, "customCode.syntax", ([error]) => ({ error })],
	// lib/website-domain-rules.js, lib/website-domains.js
	["Enter a subdomain like news.example.com", "websiteDomain.format"],
	["This domain can't be used", "websiteDomain.reserved"],
	[/^Use a subdomain, like (\S+)$/, "websiteDomain.subdomain", ([host]) => ({ host })],
	["This server doesn't put websites on your own domain", "websiteDomain.off"],
	[/^(\S+) is already used by another Biplamail newsletter$/, "websiteDomain.taken", ([host]) => ({ host })],
	[/^(\S+) is used by another site on Vercel, where Biplamail runs\. Remove it there, then check again\.$/, "websiteDomain.onVercel", ([host]) => ({ host })],
	[/^Couldn't connect (\S+) yet\. Try again later\.$/, "websiteDomain.connectFailed", ([host]) => ({ host })],
	["Add a domain for the website first", "websiteDomain.addFirst"],
	[/^Remove (\S+) first: a newsletter has one domain at a time$/, "websiteDomain.oneAtATime", ([host]) => ({ host })],
	["The newsletter has no website domain", "websiteDomain.none"],
	// lib/actions/billing.js change_plan, after its field
	[/^(.+) isn't on sale yet\. get_billing lists the plans on sale$/, "billing.notOnSale", ([plan]) => ({ plan })],
];

// { key, values } for a message the table knows, or null; withWords(values, t), when it has one, puts the values that are
// English themselves, like a record's name or a nested message, in t's words. A message for one field, "name: Add their name", keeps the
// field's name before the words: { key, values, field }.
export function findErrorWords(message) {
	const text = String(message ?? "");
	const words = matchMessage(text);
	if (words) return words;
	const [, field, rest] = /^([\w.@+-]+): (.+)$/.exec(text) ?? [];
	const inner = rest && matchMessage(rest);
	return inner ? { ...inner, field } : null;
}

function matchMessage(text) {
	for (const [pattern, key, readValues, withWords] of MESSAGES) {
		if (typeof pattern === "string") {
			if (pattern === text) return { key, ...(readValues && { values: readValues([]) }) };
			continue;
		}
		const match = pattern.exec(text);
		if (match) return { key, values: readValues(match.slice(1)), ...(withWords && { withWords }) };
	}
	return null;
}

// A message in the dashboard's language, t being the errors namespace's: its words when the table knows them, else its
// English.
export function translateMessage(t, message) {
	const words = findErrorWords(message);
	if (!words || !t.has(words.key)) return message;
	const translated = t(words.key, words.withWords ? words.withWords(words.values, t) : words.values);
	return words.field ? t("withField", { field: words.field, message: translated }) : translated;
}
