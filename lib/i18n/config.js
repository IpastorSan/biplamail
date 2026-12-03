export const LOCALES = ["es", "en"];

// DEFAULT_LOCALE is read on the server only: the browser always gets its locale from ProviderI18n.
export const DEFAULT_LOCALE = process.env.DEFAULT_LOCALE === "en" ? "en" : "es";

export const LOCALE_COOKIE = "biplamail-locale";

// What Intl formats each locale with.
export const INTL_LOCALES = { es: "es-ES", en: "en-US" };

// The weekday calendars start on, 0 being Sunday: Monday in Spain, Sunday in the US.
export const WEEK_STARTS = { es: 1, en: 0 };

// Named formats messages can use, like "{count, number, grouped}": Spanish leaves 4-digit numbers ungrouped by
// default, so "#" in a plural gives "4812" rather than "4.812".
export const FORMATS = { number: { grouped: { useGrouping: "always" } } };

export function isLocale(value) {
	return LOCALES.includes(value);
}
