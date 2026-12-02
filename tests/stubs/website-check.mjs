// Websites answered from memory instead of the network: tests put a link's { check, status } here; any other link
// answers ok.
export const websiteAnswers = new Map();
export const checkedWebsites = [];

export async function checkWebsite(link) {
	checkedWebsites.push(link);
	return websiteAnswers.get(link) ?? { check: "ok", status: 200 };
}
