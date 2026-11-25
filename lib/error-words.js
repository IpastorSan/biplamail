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

function link([text, inBlock, ...rest], names = []) {
	return { text: text ?? "", hasText: text === undefined ? "no" : "yes", inBlock: inBlock ? "yes" : "no", ...Object.fromEntries(names.map((name, index) => [name, rest[index]])) };
}

const MESSAGES = [
	// lib/content-warnings.js
	[/^(\{\{.+?\}\}) goes out as written: only \{\{first_name\}\} and your contact fields are filled in$/, "warnings.mergeTagAsWritten", ([tag]) => ({ tag, firstName: "{{first_name}}" })],
	[/^(\{\{.+?\}\}) leaves a gap for readers with no (.+): add \| and a word inside the braces$/, "warnings.mergeTagGap", ([tag, name]) => ({ tag, name })],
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
	[/^(\S+) is used by another Mailfast account$/, "domains.otherAccount", ([domain]) => ({ domain })],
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
	[/^(\S+) is reserved for Mailfast, pick another slug$/, "newsletters.slugReserved", ([slug]) => ({ slug })],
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
];

// { key, values } for a message the table knows, or null. A message for one field, "name: Add their name", keeps the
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
	for (const [pattern, key, readValues] of MESSAGES) {
		if (typeof pattern === "string") {
			if (pattern === text) return { key };
			continue;
		}
		const match = pattern.exec(text);
		if (match) return { key, values: readValues(match.slice(1)) };
	}
	return null;
}

// A message in the dashboard's language, t being the errors namespace's: its words when the table knows them, else its
// English.
export function translateMessage(t, message) {
	const words = findErrorWords(message);
	if (!words || !t.has(words.key)) return message;
	const translated = t(words.key, words.values);
	return words.field ? t("withField", { field: words.field, message: translated }) : translated;
}
