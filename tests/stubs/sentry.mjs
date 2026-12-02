// The Sentry SDK, kept from the network: tests read what it was started with and what it was given to report.
export const calls = { init: [], requestErrors: [] };

export function reset() {
	calls.init = [];
	calls.requestErrors = [];
}

export function init(options) {
	calls.init.push(options);
}

let tags = {};

export function withScope(callback) {
	tags = {};
	callback({ setTag: (name, value) => (tags[name] = value) });
}

export function captureRequestError(error, request, context) {
	calls.requestErrors.push({ error, request, context, tags });
}
