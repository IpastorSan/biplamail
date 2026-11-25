import { createFormat } from "./format.js";
import { BACKOFF, FIRST_SEND } from "./config.js";
import { getGmailDays } from "./send-spread.js";
import { createT } from "./i18n/locale.js";

const HOUR_MS = 60 * 60 * 1000;

// The pace notice's texts (components/NoticeWarmup.jsx) in a language: t is the settings.warmup messages', format
// lib/format.js's helpers for the same locale. A component makes its own with useT or getT; the exports below are
// English.
export function createWarmupStatus(t, format) {
	const { formatNumber, formatPercent } = format;

	// Why each section of the pace notice is there, and when it stops. Its link says more.
	const STEPS_WHY = t("stepsWhy");
	const GMAIL_WHY = t("gmailWhy");
	const BACKOFF_WHY = t("backoffWhy", { hours: BACKOFF.hours });

	// "24 minutes", "27 hours", "about 3 days", as lib/send-spread.js formatPaceTime says it.
	function paceTime(hours) {
		if (hours < 1) return t("time", { unit: "minute", count: Math.max(1, Math.round(hours * 60)) });
		return hours >= 48 ? t("time", { unit: "aboutDays", count: Math.round(hours / 24) }) : t("time", { unit: "hour", count: Math.round(hours) });
	}

	// Steps are capped (FIRST_SEND), so on a large list the first one is a fraction of a percent.
	function formatShare(part, total) {
		const percent = (part / total) * 100;
		if (percent >= 1) return formatPercent(Math.round(percent) / 100);
		return percent < 0.1 ? t("under", { share: formatPercent(0.001) }) : formatPercent(Number(percent.toFixed(1)) / 100);
	}

	// A first send's steps (lib/first-send.js) as the notice lists them: how many each sends, its share of the new
	// contacts, and when. step: how many went out; nextAt: when the next one's check runs.
	function getStepItems(steps, { step = 0, nextAt = null, now = Date.now() } = {}) {
		const total = steps.reduce((sum, size) => sum + size, 0);
		const wait = t("time", { unit: "minute", count: FIRST_SEND.waitMinutes });
		return steps.map((size, index) => {
			const count = formatNumber(size);
			const when =
				index === step && nextAt
					? t("inAbout", { time: paceTime(Math.max(0, new Date(nextAt).getTime() - now) / HOUR_MS) })
					: t(index === 1 ? "later" : "afterThat", { wait });
			const text =
				index === 0
					? t("stepFirst", { count, share: formatShare(size, total) })
					: index === steps.length - 1
						? t("stepLast", { count, when })
						: t("stepMore", { count, share: formatShare(size, total), when });
			return { text, state: index < step ? "done" : index === step ? "current" : "next" };
		});
	}

	function formatIn(hours) {
		return hours >= 48 ? t("in", { time: paceTime(hours) }) : t("inAbout", { time: paceTime(hours) });
	}

	// A send's Gmail readers its new domain sends a later day, once it's going out (lib/sending.js markSendAfter): how
	// many, and when the first of them goes.
	function getGmailLaterTrack({ domain = null, later, laterAt, now = Date.now() }) {
		const hours = Math.max(0, new Date(laterAt).getTime() - now) / HOUR_MS;
		return {
			label: domain ?? t("thisDomain"),
			domain,
			day: 1,
			days: 2,
			isStepped: true,
			now: t("laterNow", { count: formatNumber(later), when: formatIn(hours) }),
			next: null,
		};
	}

	// A domain that holds Gmail's readers back (lib/send-spread.js) as a track of the notice: how many get a send today
	// and how many later. null when they all get it today.
	function getGmailTrack(sender, gmailEmails) {
		const counts = getGmailDays(sender, gmailEmails);
		if (!counts) return null;
		const [first, ...later] = counts;
		const rest = later.reduce((sum, count) => sum + count, 0);
		const track = {
			label: sender.domain ?? t("thisDomain"),
			domain: sender.domain,
			day: sender.hasStarted && !sender.waitMs ? sender.day : 0,
			// A back-off's days, or a new domain's first day and the next.
			days: sender.isGradual ? sender.days : sender.days + 1,
			isStepped: true,
		};
		const then = later.length > 1 ? t("overNext", { time: t("time", { unit: "day", count: later.length }) }) : t("tomorrow");
		const next = rest ? t("next", { count: formatNumber(rest), then }) : null;
		if (sender.waitMs > 0) {
			const hours = t("time", { unit: "hour", count: Math.ceil(sender.waitMs / HOUR_MS) });
			return { ...track, now: t("waiting", { hours, count: formatNumber(first) }), next };
		}
		if (first === 0) return { ...track, now: t("allLater", { count: formatNumber(rest), then }), next: null };
		return { ...track, now: t("today", { count: formatNumber(first), total: formatNumber(gmailEmails) }), next };
	}

	return { STEPS_WHY, GMAIL_WHY, BACKOFF_WHY, getStepItems, getGmailLaterTrack, getGmailTrack };
}

export const { STEPS_WHY, GMAIL_WHY, BACKOFF_WHY, getStepItems, getGmailLaterTrack, getGmailTrack } = createWarmupStatus(
	createT("en", "settings.warmup"),
	createFormat("en-US")
);
