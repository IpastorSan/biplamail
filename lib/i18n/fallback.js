// The messages useT reads without a ProviderI18n. Every root layout provides one, so browsers get none; the tests,
// which render components on their own, swap this module for one with the default locale's (tests/setup/hooks.mjs).
export const FALLBACK_MESSAGES = {};
