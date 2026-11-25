import { createFormat } from "@/lib/format";
import { CONTACT_SOURCES, SEGMENT_PRESETS } from "@/lib/segments";

const PRESET_KEYS = { Engaged: "engaged", New: "new", Inactive: "inactive", "Never opened": "neverOpened" };

// lib/segments.js's words in a page's language: describeSegment and describeCondition, the editor's presets. The API
// keeps lib/segments.js's English. t: the contacts.segmentRules translator; intlLocale: what Intl formats with.
export function createSegmentText(t, intlLocale) {
	const { formatNumber } = createFormat(intlLocale);
	const dayFormat = new Intl.DateTimeFormat(intlLocale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

	function formatDay(date) {
		return dayFormat.format(new Date(`${date}T00:00:00.000Z`));
	}

	function describeSource(value) {
		return Object.hasOwn(CONTACT_SOURCES, value) ? t(`sourcePhrases.${value}`) : t("sourceQuoted", { value });
	}

	// For checked conditions: "Opened in the last 30 days". fields: the account's own, for their names.
	function describeCondition({ field, op, value }, fields = []) {
		if (field.startsWith("fields.")) {
			const label = fields.find(({ key }) => `fields.${key}` === field)?.label ?? field.slice("fields.".length);
			const key = `customDescriptions.${op}`;
			if (!t.has(key)) return "";
			return t(key, { label, value: typeof value === "number" ? formatNumber(value) : op === "before" || op === "since" ? formatDay(value) : value });
		}
		const key = `descriptions.${field}.${op}`;
		if (!t.has(key)) return "";
		if (field === "signed_up" && (op === "before" || op === "since")) return t(key, { value: formatDay(value) });
		if (field === "source") return t(key, { value: describeSource(value) });
		return t(key, { value });
	}

	// The rules in one sentence: "Opened in the last 30 days and signed up since Oct 1, 2026".
	function describeSegment({ match, conditions }, fields = []) {
		const parts = conditions.map((condition) => describeCondition(condition, fields));
		if (parts.length === 0) return "";
		const joined = parts.map((part, index) => (index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1)));
		if (joined.length === 1) return joined[0];
		return t(match === "any" ? "joinAny" : "joinAll", { rest: joined.slice(0, -1).join(", "), last: joined.at(-1) });
	}

	// SEGMENT_PRESETS with their names in the page's language.
	const presets = SEGMENT_PRESETS.map((preset) => ({ ...preset, name: t(`presets.${PRESET_KEYS[preset.name]}`) }));

	return { describeCondition, describeSegment, presets };
}
