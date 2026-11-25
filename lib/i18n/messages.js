// Every namespace of every locale, imported statically so the bundler and node --test both read them.
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import es_common from "@/messages/es/common.json" with { type: "json" };
import es_shell from "@/messages/es/shell.json" with { type: "json" };
import es_auth from "@/messages/es/auth.json" with { type: "json" };
import es_overview from "@/messages/es/overview.json" with { type: "json" };
import es_campaigns from "@/messages/es/campaigns.json" with { type: "json" };
import es_compose from "@/messages/es/compose.json" with { type: "json" };
import es_editor from "@/messages/es/editor.json" with { type: "json" };
import es_contacts from "@/messages/es/contacts.json" with { type: "json" };
import es_newsletters from "@/messages/es/newsletters.json" with { type: "json" };
import es_settings from "@/messages/es/settings.json" with { type: "json" };
import es_help from "@/messages/es/help.json" with { type: "json" };
import es_public from "@/messages/es/public.json" with { type: "json" };
import es_reader from "@/messages/es/reader.json" with { type: "json" };
import es_emails from "@/messages/es/emails.json" with { type: "json" };
import es_errors from "@/messages/es/errors.json" with { type: "json" };
import es_marketing from "@/messages/es/marketing.json" with { type: "json" };
import en_common from "@/messages/en/common.json" with { type: "json" };
import en_shell from "@/messages/en/shell.json" with { type: "json" };
import en_auth from "@/messages/en/auth.json" with { type: "json" };
import en_overview from "@/messages/en/overview.json" with { type: "json" };
import en_campaigns from "@/messages/en/campaigns.json" with { type: "json" };
import en_compose from "@/messages/en/compose.json" with { type: "json" };
import en_editor from "@/messages/en/editor.json" with { type: "json" };
import en_contacts from "@/messages/en/contacts.json" with { type: "json" };
import en_newsletters from "@/messages/en/newsletters.json" with { type: "json" };
import en_settings from "@/messages/en/settings.json" with { type: "json" };
import en_help from "@/messages/en/help.json" with { type: "json" };
import en_public from "@/messages/en/public.json" with { type: "json" };
import en_reader from "@/messages/en/reader.json" with { type: "json" };
import en_emails from "@/messages/en/emails.json" with { type: "json" };
import en_errors from "@/messages/en/errors.json" with { type: "json" };
import en_marketing from "@/messages/en/marketing.json" with { type: "json" };

export const NAMESPACES = [
	"common",
	"shell",
	"auth",
	"overview",
	"campaigns",
	"compose",
	"editor",
	"contacts",
	"newsletters",
	"settings",
	"help",
	"public",
	"reader",
	"emails",
	"errors",
	"marketing",
];

const MESSAGES = {
	es: {
		common: es_common,
		shell: es_shell,
		auth: es_auth,
		overview: es_overview,
		campaigns: es_campaigns,
		compose: es_compose,
		editor: es_editor,
		contacts: es_contacts,
		newsletters: es_newsletters,
		settings: es_settings,
		help: es_help,
		public: es_public,
		reader: es_reader,
		emails: es_emails,
		errors: es_errors,
		marketing: es_marketing,
	},
	en: {
		common: en_common,
		shell: en_shell,
		auth: en_auth,
		overview: en_overview,
		campaigns: en_campaigns,
		compose: en_compose,
		editor: en_editor,
		contacts: en_contacts,
		newsletters: en_newsletters,
		settings: en_settings,
		help: en_help,
		public: en_public,
		reader: en_reader,
		emails: en_emails,
		errors: en_errors,
		marketing: en_marketing,
	},
};

// { [namespace]: messages } for a locale; an unknown locale gets the default's.
export function getMessages(locale) {
	return MESSAGES[locale] ?? MESSAGES[DEFAULT_LOCALE];
}

// The namespaces a root layout's client components read, all a page sends the browser: a namespace ("reader") or a
// part of one ("campaigns.frameIssue"). tests/i18n-layouts.test.mjs checks each list against the components.
export const READER_NAMESPACES = ["reader", "campaigns.frameIssue"];
export const AUTH_NAMESPACES = ["auth", "common", "shell"];

// { [namespace]: messages } for a locale, with only the namespaces and parts of namespaces listed.
export function pickMessages(locale, namespaces) {
	const messages = getMessages(locale);
	const picked = {};
	for (const name of namespaces) {
		const [namespace, ...keys] = name.split(".");
		let source = messages[namespace];
		let target = picked;
		let key = namespace;
		for (const next of keys) {
			target = target[key] ??= {};
			source = source?.[next];
			key = next;
		}
		target[key] = source;
	}
	return picked;
}
