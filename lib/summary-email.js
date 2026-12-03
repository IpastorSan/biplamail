import { createFormat } from "./format.js";
import { INTL_LOCALES } from "./i18n/config.js";
import { formatLinkUrl } from "./link-stats.js";
import { getOwnerT, toOwnerLocale, translateOwnerText } from "./owner-i18n.js";
import { SUMMARY_HOUR } from "./summary.js";

// The summary email itself: a newsletter's overview in a few lines, light and quiet, built from tables and inline
// styles so Gmail, Apple Mail and Outlook all draw it, with a dark version for the apps that ask for one. In its owner's
// language (lib/owner-i18n.js). Pure: the job sends it, the newsletter's notifications page previews it and tests read it.

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const COLORS = {
	page: "#fafafa",
	card: "#ffffff",
	border: "#e9e9eb",
	rule: "#f0f0f1",
	text: "#18181b",
	soft: "#52525b",
	muted: "#71717a",
	faint: "#a1a1aa",
	panel: "#f7f7f8",
	bar: "#e4e4e7",
	up: "#15803d",
};
const CHART_HEIGHT = 64;
const MAX_LINK_LENGTH = 44;
const WEB_URL = /^https?:\/\//i;
const dateFormats = new Map();

// Its dates, in UTC like the date keys they come from: "Oct 12", "Sun, Oct 25", "Oct".
function getDateFormats(locale) {
	const intlLocale = INTL_LOCALES[locale];
	if (!dateFormats.has(intlLocale)) {
		dateFormats.set(intlLocale, {
			monthDay: new Intl.DateTimeFormat(intlLocale, { month: "short", day: "numeric", timeZone: "UTC" }),
			weekdayMonthDay: new Intl.DateTimeFormat(intlLocale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }),
			month: new Intl.DateTimeFormat(intlLocale, { month: "short", timeZone: "UTC" }),
		});
	}
	return dateFormats.get(intlLocale);
}

// What it's said with: its words, lib/format.js's helpers and its dates, in a language.
function getWords(locale) {
	const language = toOwnerLocale(locale);
	return { language, t: getOwnerT(language, "summary"), format: createFormat(INTL_LOCALES[language]), dates: getDateFormats(language) };
}

function escapeHtml(value) {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function toDate(dateKey) {
	const [year, month, day] = dateKey.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day));
}

// "Oct 12 – 18", or "Sep 28 – Oct 4" across two months.
export function formatPeriodLabel({ frequency, startKey, lastKey }, locale = "en") {
	const { t, dates } = getWords(locale);
	if (frequency === "daily") return dates.weekdayMonthDay.format(toDate(lastKey));
	const start = toDate(startKey);
	const last = toDate(lastKey);
	const values = { start: dates.monthDay.format(start), last: dates.monthDay.format(last), startDay: start.getUTCDate(), lastDay: last.getUTCDate() };
	return t(dates.month.format(start) === dates.month.format(last) ? "periodInMonth" : "period", values);
}

function formatShare(part, total, words) {
	return words.format.formatRate(part, total) ?? "–";
}

function formatAverageText(delta, { t, format }) {
	if (Number((delta * 100).toFixed(1)) === 0) return t("average.same");
	return t("average.change", { change: format.formatRateChange(delta) });
}

// "+4 vs last week", with rises in green: the other changes say the number without judging it.
function describeCountChange(current, previous, frequency, { t, format }) {
	if (previous === null || previous === undefined) return { text: "", isUp: false };
	const difference = current - previous;
	if (difference === 0) return { text: t("change.same", { frequency }), isUp: false };
	return { text: t("change.difference", { frequency, change: format.formatSigned(difference) }), isUp: difference > 0 };
}

function describeGrowth(total, previousTotal, { t, format }) {
	if (!previousTotal || total === previousTotal) return { text: total === previousTotal ? t("noChange") : "", isUp: false };
	const change = ((total - previousTotal) / previousTotal) * 100;
	const rounded = Math.abs(change) < 0.1 ? change.toFixed(2) : change.toFixed(1);
	return { text: `${change > 0 ? "+" : "−"}${format.formatPercent(Math.abs(Number(rounded)) / 100)}`, isUp: change > 0 };
}

function shortenLink(url) {
	const text = formatLinkUrl(url);
	return text.length > MAX_LINK_LENGTH ? `${text.slice(0, MAX_LINK_LENGTH - 1)}…` : text;
}

function headline(joined, { t, format }) {
	return t("headline", { count: Math.max(joined, 0), signed: format.formatSigned(joined) });
}

export function getSummarySubject({ frequency, newsletter, locale = "en" }) {
	const { t, format } = getWords(locale);
	const { joined } = newsletter.subscribers;
	return t("subject", { name: newsletter.name, frequency, count: Math.max(joined, 0), signed: format.formatSigned(joined) });
}

function stat({ label, value, change }) {
	return `<td class="stat" width="33%" valign="top" style="padding:20px 12px 0 0;vertical-align:top">
		<div class="muted" style="font-size:12px;line-height:16px;color:${COLORS.muted}">${escapeHtml(label)}</div>
		<div class="fg num" style="margin-top:4px;font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.02em;color:${COLORS.text};font-variant-numeric:tabular-nums">${escapeHtml(value)}</div>
		<div class="${change.isUp ? "up" : "muted"}" style="margin-top:2px;font-size:12px;line-height:16px;color:${change.isUp ? COLORS.up : COLORS.muted};font-variant-numeric:tabular-nums">${escapeHtml(change.text) || "&nbsp;"}</div>
	</td>`;
}

function renderChart({ frequency, bars }, { t, dates }) {
	const max = Math.max(...bars.map(({ joined }) => joined), 0);
	const cells = bars
		.map((bar, index) => {
			const isLast = index === bars.length - 1;
			const height = max ? Math.max(3, Math.round((bar.joined / max) * CHART_HEIGHT)) : 3;
			const color = isLast ? COLORS.text : COLORS.bar;
			return `<td valign="bottom" style="height:${CHART_HEIGHT}px;padding:0 ${bars.length > 10 ? 2 : 4}px;vertical-align:bottom">
				<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="${isLast ? "bar-now" : "bar"}" height="${height}" bgcolor="${color}" style="height:${height}px;line-height:${height}px;font-size:0;background-color:${color};border-radius:3px 3px 1px 1px">&nbsp;</td></tr></table>
			</td>`;
		})
		.join("");
	const span = t("chart.span", { frequency, count: bars.length });
	const label = bars.map(({ joined }) => joined).join(", ");
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px">
		<tr>
			<td class="fg" style="font-size:13px;line-height:18px;font-weight:500;color:${COLORS.text}">${t("chart.title")}</td>
			<td class="muted" align="right" style="font-size:12px;line-height:18px;color:${COLORS.muted}">${span}</td>
		</tr>
	</table>
	<table role="img" aria-label="${escapeHtml(t("chart.label", { frequency, list: label }))}" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;table-layout:fixed"><tr>${cells}</tr></table>
	<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px">
		<tr>
			<td class="faint" style="font-size:11px;line-height:14px;color:${COLORS.faint}">${escapeHtml(dates.monthDay.format(toDate(bars[0].startKey)))}</td>
			<td class="faint" align="right" style="font-size:11px;line-height:14px;color:${COLORS.faint}">${t("chart.now", { frequency })}</td>
		</tr>
	</table>`;
}

function rate(label, value, delta, words) {
	const isUp = delta !== null && delta !== undefined && Number((delta * 100).toFixed(1)) > 0;
	const note = delta === null || delta === undefined ? "" : formatAverageText(delta, words);
	return `<td width="50%" valign="top" style="padding-top:14px;vertical-align:top">
		<div class="muted" style="font-size:12px;line-height:16px;color:${COLORS.muted}">${label}</div>
		<div class="fg num" style="margin-top:2px;font-size:20px;line-height:26px;font-weight:600;letter-spacing:-0.02em;color:${COLORS.text};font-variant-numeric:tabular-nums">${value}</div>
		<div class="${isUp ? "up" : "muted"}" style="font-size:12px;line-height:16px;color:${isUp ? COLORS.up : COLORS.muted}">${escapeHtml(note) || "&nbsp;"}</div>
	</td>`;
}

function renderIssue(issue, campaignUrl, words) {
	const { t, format, dates } = words;
	const dateText = dates.monthDay.format(new Date(issue.startedAt));
	const comparison = issue.isSettled ? issue.comparison : null;
	const topLink =
		issue.topLink && WEB_URL.test(issue.topLink.url)
			? `<tr><td colspan="2" class="soft" style="padding-top:14px;font-size:13px;line-height:18px;color:${COLORS.soft}">${t("issue.mostClicked")} <a href="${escapeHtml(issue.topLink.url)}" class="fg" style="color:${COLORS.text};text-decoration:underline;text-underline-offset:2px">${escapeHtml(shortenLink(issue.topLink.url))}</a> <span class="muted" style="color:${COLORS.muted}">· ${t("issue.people", { count: issue.topLink.clickers, number: format.formatNumber(issue.topLink.clickers) })}</span></td></tr>`
			: "";
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px">
		<tr><td class="panel" bgcolor="${COLORS.panel}" style="background-color:${COLORS.panel};border-radius:12px;padding:18px 20px">
			<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
				<tr>
					<td class="muted" style="font-size:12px;line-height:16px;color:${COLORS.muted}">${t(issue.isInPeriod ? "issue.sent" : "issue.latest")} · ${escapeHtml(dateText)}${issue.isSettled ? "" : ` · ${t("issue.soFar")}`}</td>
					<td align="right" style="font-size:12px;line-height:16px"><a href="${escapeHtml(campaignUrl)}" class="muted" style="color:${COLORS.muted};text-decoration:none">${t("issue.report")} &rarr;</a></td>
				</tr>
				<tr><td colspan="2" style="padding-top:4px"><a href="${escapeHtml(campaignUrl)}" class="fg" style="font-size:15px;line-height:21px;font-weight:600;color:${COLORS.text};text-decoration:none">${escapeHtml(issue.subject || t("untitled"))}</a></td></tr>
				<tr>
					${rate(t("issue.opened"), formatShare(issue.opened, issue.reached, words), comparison?.opened, words)}
					${rate(t("issue.clicked"), formatShare(issue.clicked, issue.reached, words), comparison?.clicked, words)}
				</tr>
				${topLink}
			</table>
		</td></tr>
	</table>`;
}

const DARK_STYLES = `
	:root { color-scheme: light dark; supported-color-schemes: light dark; }
	@media (prefers-color-scheme: dark) {
		.page { background-color: #0a0a0a !important; }
		.card { background-color: #141415 !important; border-color: #27272a !important; }
		.panel { background-color: #1c1c1e !important; }
		.fg, .fg a { color: #fafafa !important; }
		.soft { color: #d4d4d8 !important; }
		.muted, .muted a { color: #a1a1aa !important; }
		.faint { color: #71717a !important; }
		.up { color: #4ade80 !important; }
		.line { border-color: #27272a !important; }
		.bar { background-color: #3f3f46 !important; }
		.bar-now { background-color: #fafafa !important; }
		.button { background-color: #fafafa !important; }
		.button a { color: #0a0a0a !important; }
	}
	@media (max-width: 520px) {
		.card { padding: 26px 20px 24px !important; }
		.hero { font-size: 32px !important; line-height: 38px !important; }
		.stat .num { font-size: 20px !important; line-height: 26px !important; }
	}
`;

// newsletter: what lib/summary-data.js summarizeNewsletter says about it over the period. locale: its owner's.
export function renderSummaryEmail({ frequency, period, newsletter: main, links, postalAddress, locale = "en" }) {
	const words = getWords(locale);
	const { language, t, format } = words;
	const { subscribers } = main;
	const line = translateOwnerText(main.lineText ?? main.line, language);
	const shareLabel = t("share", { frequency });
	const periodLabel = formatPeriodLabel({ frequency, ...period }, language);
	const subject = getSummarySubject({ frequency, newsletter: main, locale: language });
	const total = format.formatNumber(subscribers.total);
	const previewText = `${t("subscribers", { count: subscribers.total, number: total })}. ${line}`;
	const schedule = t("schedule", { frequency, hour: format.formatHour(SUMMARY_HOUR) });
	const growth = describeGrowth(subscribers.total, subscribers.previousTotal, words);
	const joinedChange = describeCountChange(subscribers.joined, subscribers.previousJoined, frequency, words);
	const unsubscribedChange = describeCountChange(main.unsubscribed, main.previousUnsubscribed, frequency, words);
	const kicker = t("kicker", { frequency });
	const footerLink = (chunks) => `<a href="${escapeHtml(links.settingsUrl)}" class="muted" style="color:${COLORS.muted};text-decoration:underline">${chunks}</a>`;

	const html = `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<style>${DARK_STYLES}</style>
</head>
<body class="page" style="margin:0;padding:0;background-color:${COLORS.page};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(previewText)}${"&#8199;&#65279;&#847; ".repeat(40)}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.page}" style="background-color:${COLORS.page}">
<tr><td align="center" style="padding:32px 12px 40px">
	<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;font-family:${FONT}">
		<tr><td style="padding:0 4px 18px">
			<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
				<tr>
					<td valign="middle" style="vertical-align:middle">
						<a href="${escapeHtml(links.appUrl)}" style="text-decoration:none"><img src="${escapeHtml(links.logoUrl)}" width="22" height="22" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:6px;background-color:#ffffff"><span class="fg" style="display:inline-block;vertical-align:middle;padding-left:8px;font-size:15px;line-height:22px;font-weight:600;letter-spacing:-0.01em;color:${COLORS.text}">Biplamail</span></a>
					</td>
					<td class="muted" align="right" valign="middle" style="vertical-align:middle;font-size:13px;line-height:22px;color:${COLORS.muted}">${escapeHtml(periodLabel)}</td>
				</tr>
			</table>
		</td></tr>
		<tr><td class="card" bgcolor="${COLORS.card}" style="background-color:${COLORS.card};border:1px solid ${COLORS.border};border-radius:16px;padding:32px 32px 30px">
			<div class="muted" style="font-size:13px;line-height:18px;color:${COLORS.muted}">${kicker} · ${escapeHtml(main.name)}</div>
			<div class="fg hero" style="margin-top:6px;font-size:40px;line-height:46px;font-weight:600;letter-spacing:-0.035em;color:${COLORS.text};font-variant-numeric:tabular-nums">${escapeHtml(headline(subscribers.joined, words))}</div>
			<div class="soft" style="margin-top:10px;font-size:15px;line-height:22px;color:${COLORS.soft}">${escapeHtml(line)}</div>

			<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px">
				<tr><td colspan="3" class="line" style="border-top:1px solid ${COLORS.rule};font-size:0;line-height:0">&nbsp;</td></tr>
				<tr>
					${stat({ label: t("stats.subscribers"), value: total, change: growth })}
					${stat({ label: t("stats.new"), value: format.formatNumber(subscribers.joined), change: joinedChange })}
					${stat({ label: t("stats.unsubscribed"), value: format.formatNumber(main.unsubscribed), change: { ...unsubscribedChange, isUp: false } })}
				</tr>
			</table>

			${subscribers.bars.length ? renderChart({ frequency, bars: subscribers.bars }, words) : ""}
			${main.issue ? renderIssue(main.issue, links.campaignUrl, words) : ""}

			<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:32px">
				<tr>
					<td class="button" bgcolor="${COLORS.text}" style="background-color:${COLORS.text};border-radius:10px">
						<a href="${escapeHtml(links.dashboardUrl)}" style="display:inline-block;padding:11px 18px;font-size:14px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none">${t("openDashboard")}</a>
					</td>
					${links.shareUrl ? `<td style="padding-left:18px"><a href="${escapeHtml(links.shareUrl)}" class="fg" style="font-size:14px;line-height:20px;font-weight:500;color:${COLORS.text};text-decoration:underline;text-underline-offset:3px">${shareLabel}</a></td>` : ""}
				</tr>
			</table>
		</td></tr>
		<tr><td class="faint" style="padding:22px 4px 0;font-size:12px;line-height:18px;color:${COLORS.faint}">
			${t("footer.why", { schedule, name: escapeHtml(main.name) })} ${t.markup("footer.change", { change: footerLink, off: footerLink })}${postalAddress ? `<br><br>Biplamail · ${escapeHtml(postalAddress)}` : ""}
		</td></tr>
	</table>
</td></tr>
</table>
</body>
</html>`;

	const text = [
		`${kicker} · ${main.name} · ${periodLabel}`,
		"",
		headline(subscribers.joined, words),
		line,
		"",
		`${t("stats.subscribers")}: ${total}${growth.text ? ` (${growth.text})` : ""}`,
		`${t("stats.new")}: ${format.formatNumber(subscribers.joined)}${joinedChange.text ? ` (${joinedChange.text})` : ""}`,
		`${t("stats.unsubscribed")}: ${format.formatNumber(main.unsubscribed)}`,
		...(main.issue
			? [
					"",
					`${t(main.issue.isInPeriod ? "issue.sent" : "issue.latest")}: ${main.issue.subject || t("untitled")}`,
					`${t("issue.opened")} ${formatShare(main.issue.opened, main.issue.reached, words)} · ${t("issue.clicked")} ${formatShare(main.issue.clicked, main.issue.reached, words)}`,
					...(main.issue.topLink ? [`${t("issue.mostClicked")} ${formatLinkUrl(main.issue.topLink.url)}`] : []),
				]
			: []),
		"",
		`${t("openDashboard")}: ${links.dashboardUrl}`,
		...(links.shareUrl ? [`${shareLabel}: ${links.shareUrl}`] : []),
		"",
		t("footer.why", { schedule, name: main.name }),
		`${t("footer.changeText")}: ${links.settingsUrl}`,
		...(postalAddress ? ["", `Biplamail · ${postalAddress}`] : []),
	].join("\n");

	return {
		subject,
		previewText,
		html,
		text,
		// One-click unsubscribe (RFC 8058): mail apps show an Unsubscribe button that posts here.
		headers: { "List-Unsubscribe": `<${links.oneClickUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
	};
}
