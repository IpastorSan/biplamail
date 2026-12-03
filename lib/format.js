import { createTranslator } from "use-intl/core";
import { INTL_LOCALES } from "@/lib/i18n/config";
import en from "@/messages/en/common.json" with { type: "json" };
import es from "@/messages/es/common.json" with { type: "json" };

const LOCALES_BY_INTL = Object.fromEntries(Object.entries(INTL_LOCALES).map(([locale, intlLocale]) => [intlLocale, locale]));
// Only the common namespace: client components that format would otherwise carry every message.
const COMMON = { es, en };
const WINDOWS = { "1 m": "minute", "1 h": "hour", "1 d": "day" };
const formats = new Map();

// The format helpers bound to an Intl locale ("es-ES", "en-US"), each under the name and with the arguments it has
// below. Their words come from the common namespace's format messages.
export function createFormat(intlLocale) {
	if (!formats.has(intlLocale)) formats.set(intlLocale, buildFormat(intlLocale));
	return formats.get(intlLocale);
}

function buildFormat(intlLocale) {
	const locale = LOCALES_BY_INTL[intlLocale] ?? "en";
	const t = createTranslator({ locale, messages: { common: COMMON[locale] }, namespace: "common.format" });
	// Spanish leaves 4-digit numbers ungrouped by default; Biplamail shows "4.812" like "14.812".
	const numberFormat = new Intl.NumberFormat(intlLocale, { useGrouping: "always" });
	const compactFormat = new Intl.NumberFormat(intlLocale, { notation: "compact", maximumFractionDigits: 1 });
	const usdFormat = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD", maximumFractionDigits: 0, useGrouping: "always" });
	const usdCentsFormat = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "USD", minimumFractionDigits: 2, useGrouping: "always" });
	const decimalSeparator = new Intl.NumberFormat(intlLocale).formatToParts(0.5).find(({ type }) => type === "decimal").value;
	const percentParts = new Intl.NumberFormat(intlLocale, { style: "percent" }).formatToParts(0.01);
	const isClock24 = !new Intl.DateTimeFormat(intlLocale, { hour: "numeric" }).resolvedOptions().hour12;

	// "12.5" -> "12,5" in Spanish.
	function decimal(text) {
		return decimalSeparator === "." ? text : text.replace(".", decimalSeparator);
	}

	// "12.5" -> "12.5%", or "12,5 %" in Spanish.
	function percent(text) {
		return percentParts.map(({ type, value }) => (type === "integer" ? decimal(text) : value)).join("");
	}

	function formatNumber(value) {
		return numberFormat.format(value || 0);
	}

	// "$19", "$1,490"
	function formatUsd(value) {
		return usdFormat.format(value);
	}

	// "$0.95", "$15.83"
	function formatUsdCents(value) {
		return usdCentsFormat.format(value);
	}

	// 0.0008 -> "0.08%"
	function formatPercent(rate) {
		return percent(String(Number((rate * 100).toFixed(2))));
	}

	// "1 contact", "2,239 contacts"
	function formatCount(value, noun) {
		return `${formatNumber(value)} ${noun}${value === 1 ? "" : "s"}`;
	}

	function formatCompact(value) {
		return compactFormat.format(value || 0);
	}

	// A rate limit's window, in Upstash's format: "1 h" -> "an hour"; other windows stay as they are.
	function formatWindow(value) {
		return WINDOWS[value] ? t("window", { unit: WINDOWS[value] }) : value;
	}

	// The format helpers return null for a missing value; pages show it with TextEmpty.
	function formatRate(part, total, digits = 1) {
		const value = Number(part);
		if (!total || part === undefined || part === null || !Number.isFinite(value)) return null;
		return percent(((value / total) * 100).toFixed(digits));
	}

	// "One idea a week" -> "One idea a week."; "Who's in?" stays as it is.
	function formatSentence(text) {
		const sentence = String(text ?? "").replace(/\s+/g, " ").trim();
		return !sentence || /[.!?…]["'”’)]*$/.test(sentence) ? sentence : `${sentence}.`;
	}

	// "+1,204", "−32", "0"
	function formatSigned(value) {
		const sign = value > 0 ? "+" : value < 0 ? "−" : "";
		return `${sign}${formatNumber(Math.abs(value))}`;
	}

	// "+8%" for a count; for a rate, the difference between the two rates: 41.8% then 39.1% is "−2.7%".
	function formatChange(value, { digits = 0 } = {}) {
		if (value === null || value === undefined || !Number.isFinite(value)) return null;
		const rounded = Number(value.toFixed(digits));
		const sign = rounded > 0 ? "+" : rounded < 0 ? "−" : "";
		return `${sign}${percent(Math.abs(rounded).toFixed(digits))}`;
	}

	// The difference between two rates, in percent like the overview's changes: 0.042 -> "+4.2%", -0.004 -> "−0.4%".
	function formatRateChange(delta, digits = 1) {
		return typeof delta === "number" ? formatChange(delta * 100, { digits }) : null;
	}

	// "Tue 9 AM", or "Tue 9:30 AM" in a timezone with a half-hour offset.
	function formatWeekdayHour(value, timeZone) {
		const date = new Date(value);
		const weekday = date.toLocaleDateString(intlLocale, { weekday: "short", timeZone });
		const minutes = Number(new Intl.DateTimeFormat(intlLocale, { minute: "numeric", timeZone }).format(date));
		const time = date.toLocaleTimeString(intlLocale, { hour: "numeric", ...((minutes || isClock24) && { minute: "2-digit" }), timeZone });
		return `${weekday} ${time}`;
	}

	// "2 PM" for 14, or "14:00" where clocks run to 24 and a bare "14" would read as a number.
	function formatHour(hour) {
		return new Date(Date.UTC(2000, 0, 1, hour)).toLocaleTimeString(intlLocale, { hour: "numeric", ...(isClock24 && { minute: "2-digit" }), timeZone: "UTC" });
	}

	function currentYear() {
		return new Date().getFullYear();
	}

	// "Oct 7, 2026", in timeZone when it's given.
	function formatDate(value, timeZone) {
		if (!value) return null;
		return new Date(value).toLocaleDateString(intlLocale, { month: "short", day: "numeric", year: "numeric", timeZone });
	}

	// "Oct 7, 2026, 4:00 PM" in the given timezone, for server-rendered pages.
	function formatDateTime(value, timeZone) {
		if (!value) return null;
		return new Date(value).toLocaleString(intlLocale, {
			month: "short",
			day: "numeric",
			year: "numeric",
			hour: "numeric",
			minute: "2-digit",
			timeZone,
		});
	}

	// "Wed, Oct 7, 4:00 PM" in the browser's timezone; on the server it would be UTC.
	function formatSendTime(value) {
		return new Date(value).toLocaleString(intlLocale, {
			weekday: "short",
			month: "short",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit",
		});
	}

	function formatRelative(value, now = Date.now()) {
		if (!value) return null;
		const seconds = Math.round((now - new Date(value).getTime()) / 1000);
		if (seconds < 60) return t("justNow");
		const units = [
			["year", 31536000],
			["month", 2592000],
			["day", 86400],
			["hour", 3600],
			["minute", 60],
		];
		const [unit, size] = units.find(([, size]) => seconds >= size);
		const amount = Math.floor(seconds / size);
		return t("ago", { count: amount, unit });
	}

	// For a narrow list: "now", "5m", "3h", "6d", then the date, "Oct 7", with its year once it's another one's.
	function formatRelativeShort(value, now = Date.now()) {
		if (!value) return null;
		const date = new Date(value);
		const minutes = Math.floor((now - date.getTime()) / 60_000);
		if (minutes < 1) return t("now");
		if (minutes < 60) return t("short", { count: minutes, unit: "minute" });
		if (minutes < 24 * 60) return t("short", { count: Math.floor(minutes / 60), unit: "hour" });
		if (minutes < 7 * 24 * 60) return t("short", { count: Math.floor(minutes / (24 * 60)), unit: "day" });
		const isThisYear = date.getFullYear() === new Date(now).getFullYear();
		return date.toLocaleDateString(intlLocale, { month: "short", day: "numeric", ...(!isThisYear && { year: "numeric" }) });
	}

	return {
		formatNumber,
		formatUsd,
		formatUsdCents,
		formatPercent,
		formatCount,
		formatCompact,
		formatWindow,
		formatRate,
		formatSentence,
		formatSigned,
		formatChange,
		formatRateChange,
		formatWeekdayHour,
		formatHour,
		currentYear,
		formatDate,
		formatDateTime,
		formatSendTime,
		formatRelative,
		formatRelativeShort,
	};
}

// Everything that isn't translated yet, the API and emails format in English, as they always have.
export const {
	formatNumber,
	formatUsd,
	formatUsdCents,
	formatPercent,
	formatCount,
	formatCompact,
	formatWindow,
	formatRate,
	formatSentence,
	formatSigned,
	formatChange,
	formatRateChange,
	formatWeekdayHour,
	formatHour,
	currentYear,
	formatDate,
	formatDateTime,
	formatSendTime,
	formatRelative,
	formatRelativeShort,
} = createFormat("en-US");
