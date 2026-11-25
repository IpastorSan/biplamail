import { formatDateKeyRange } from "./time-zone.js";

// An overview period (lib/overview-series.js) in the page's language: label names it, span says how long it is. t:
// the settings.period messages; intlLocale: what a custom range's days are written in.
export function describePeriod(period, t, intlLocale) {
	if (!period.from) return { label: t("label", { days: period.days }), span: t("span", { days: period.days }) };
	return { label: formatDateKeyRange(period.from, period.to, intlLocale), span: t("rangeSpan", { days: period.days }) };
}
