import "server-only";
import dns from "node:dns";
import https from "node:https";
import net from "node:net";
import { isPublicAddress } from "./remote-image.js";

const TIMEOUT_MS = 5_000;

// Checked when the connection opens, as remote images are, so a host can't pass the check with one address and answer
// from another.
function publicLookup(hostname, options, callback) {
	dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
		if (error) return callback(error);
		if (addresses.length === 0 || addresses.some(({ address }) => !isPublicAddress(address))) {
			return callback(Object.assign(new Error("Not a public address"), { code: "not_public" }));
		}
		if (options.all) return callback(null, addresses);
		return callback(null, addresses[0].address, addresses[0].family);
	});
}

// Whether a site a newsletter links to answers, for the account review (lib/account-risk.js): { check, status }, check
// being ok (under 400; a redirect counts, and isn't followed), error (400 or more) or unreachable (not a plain https://
// link on a public address, or no answer in TIMEOUT_MS). Only the status line is read.
export function checkWebsite(link, { lookup = publicLookup, timeoutMs = TIMEOUT_MS } = {}) {
	let url;
	try {
		url = new URL(link);
	} catch {
		return Promise.resolve({ check: "unreachable", status: null });
	}
	const hostname = url.hostname.replace(/^\[|\]$/g, "");
	const isPlain = url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443");
	if (!isPlain || (net.isIP(hostname) && !isPublicAddress(hostname))) return Promise.resolve({ check: "unreachable", status: null });

	return new Promise((resolve) => {
		const request = https.get(url, { lookup, timeout: timeoutMs, signal: AbortSignal.timeout(timeoutMs), headers: { accept: "text/html" } }, (response) => {
			const status = response.statusCode;
			response.destroy();
			resolve({ check: status < 400 ? "ok" : "error", status });
		});
		request.on("timeout", () => request.destroy(new Error("timeout")));
		request.on("error", () => resolve({ check: "unreachable", status: null }));
	});
}
