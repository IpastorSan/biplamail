import { formatCompact, formatNumber, formatUsd, formatUsdCents } from "./format.js";
import { INTERVALS, PLANS, YEARLY_MONTHS, getCheckoutPath, getPrice, getPricePerThousand } from "./plans.js";

// What SliderPricing shows, on the pricing pages, the billing page and the paywall: the plans ready to
// display, with a price for each billing period, starting on the given plan. plans: the ones on sale. The numbers come
// too, so SliderPricing writes them in the page's language.
export function getPricing(initialPlanId = PLANS[0].id, plans = PLANS) {
	const largest = plans.at(-1).emailsPerMonth;
	const stops = plans.map((plan) => ({
		id: plan.id,
		name: plan.name,
		emails: formatNumber(plan.emailsPerMonth),
		emailsShort: formatCompact(plan.emailsPerMonth),
		subscribers: formatNumber(plan.subscribers),
		emailsPerMonth: plan.emailsPerMonth,
		subscriberCount: plan.subscribers,
		// A fourth root keeps the smaller plans' bars tall enough to read, and apart, next to one 250 times bigger.
		bar: (plan.emailsPerMonth / largest) ** 0.25,
		prices: Object.fromEntries(
			INTERVALS.map((interval) => [
				interval,
				{
					price: formatUsd(getPrice(plan, interval)),
					monthly: formatUsdCents(getPrice(plan, interval) / 12),
					perThousand: formatUsdCents(getPricePerThousand(plan, interval)),
					href: getCheckoutPath(plan.id, interval),
					amounts: {
						price: getPrice(plan, interval),
						monthly: getPrice(plan, interval) / 12,
						perThousand: getPricePerThousand(plan, interval),
					},
				},
			])
		),
	}));
	return { plans: stops, freeMonths: 12 - YEARLY_MONTHS, initialIndex: Math.max(0, plans.findIndex(({ id }) => id === initialPlanId)) };
}
