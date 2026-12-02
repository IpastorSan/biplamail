import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { describe, test } from "node:test";
import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";

// The models that don't take the accountScoped plugin, each with why: every other model in models/ must take it, so
// a new model with account data can't skip the check that its queries name the account.
const UNSCOPED = {
	Account: "the tenant itself: its _id is the accountId the other models hold.",
	Alert: "admin and job data with platform alerts that have no account; owners see their alerts as Notifications.",
	AttentionDismissal: "the admin page's own record of what an admin set aside, across accounts.",
	DomainList: "downloaded lists of domains, shared by every account.",
	DomainRegistration: "a domain's registration date from RDAP, shared by every account.",
	GlobalSuppression: "the never-email list every account shares, by email hash, naming no account.",
	MailDomain: "what DNS said about a subscriber's domain, shared by every account.",
	PostmasterConnection: "the platform's single Google Postmaster Tools connection; lastRun names accounts only for admins.",
};

const MODELS_DIR = new URL("../models/", import.meta.url);

async function loadModels() {
	const files = (await readdir(MODELS_DIR)).filter((file) => file.endsWith(".js"));
	return Promise.all(files.map(async (file) => (await import(new URL(file, MODELS_DIR))).default));
}

function isAccountScoped(schema) {
	return schema.plugins.some(({ fn }) => fn === accountScoped);
}

// Every path, nested and in arrays of subdocuments too, that is an accountId or refers to an Account.
function findAccountReferences(schema, prefix = "") {
	const references = [];
	schema.eachPath((path, type) => {
		const name = path.split(".").at(-1);
		const ref = type.options?.ref ?? type.caster?.options?.ref;
		if (name === "accountId" || ref === "Account") references.push(prefix + path);
		if (type.schema) references.push(...findAccountReferences(type.schema, `${prefix}${path}.`));
	});
	return references;
}

function findUnlisted(models) {
	return models
		.filter((model) => !isAccountScoped(model.schema) && !UNSCOPED[model.modelName])
		.map((model) => {
			const references = findAccountReferences(model.schema);
			return references.length ? `${model.modelName} (${references.join(", ")})` : model.modelName;
		});
}

describe("tenant models", () => {
	test("every model takes the accountScoped plugin or is listed with a reason", async () => {
		const unlisted = findUnlisted(await loadModels());
		assert.deepEqual(unlisted, [], `Add accountScoped to these models, or list them in UNSCOPED with why: ${unlisted.join("; ")}`);
	});

	test("every listed model exists and still has no plugin", async () => {
		const models = new Map((await loadModels()).map((model) => [model.modelName, model]));
		for (const [name, reason] of Object.entries(UNSCOPED)) {
			assert.ok(models.has(name), `${name} is listed but isn't in models/`);
			assert.ok(!isAccountScoped(models.get(name).schema), `${name} takes the plugin now: take it off the list`);
			assert.ok(reason.trim(), `${name} is listed without a reason`);
		}
	});

	test("a model with an account reference and no plugin is caught", () => {
		const schema = (fields) => new mongoose.Schema(fields);
		const scoped = schema({ name: String });
		scoped.plugin(accountScoped);
		const models = [
			{ modelName: "ThrowawayFlat", schema: schema({ accountId: mongoose.Schema.Types.ObjectId }) },
			{ modelName: "ThrowawayRef", schema: schema({ owner: { type: mongoose.Schema.Types.ObjectId, ref: "Account" } }) },
			{ modelName: "ThrowawayNested", schema: schema({ runs: [{ accountId: String }] }) },
			{ modelName: "ThrowawayScoped", schema: scoped },
			{ modelName: "Account", schema: schema({ name: String }) },
		];
		assert.deepEqual(findUnlisted(models), [
			"ThrowawayFlat (accountId)",
			"ThrowawayRef (owner)",
			"ThrowawayNested (runs.accountId)",
		]);
	});
});
