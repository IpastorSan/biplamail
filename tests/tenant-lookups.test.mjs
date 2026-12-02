import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { accountScoped, guardJoins } from "../lib/account-scope.js";
import { startTestApp } from "./helpers/app.mjs";

// The joins the first $match doesn't scope ($lookup, $unionWith, $graphLookup), and the reads that can't take a filter
// (estimatedDocumentCount, change streams): lib/account-scope.js refuses them on customer data unless they name the
// account or say crossAccount.
let app;
let m;
const alice = new mongoose.Types.ObjectId();
const bob = new mongoose.Types.ObjectId();
const newsletterId = new mongoose.Types.ObjectId();

before(async () => {
	app = await startTestApp();
	m = {
		Account: (await import("../models/Account.js")).default,
		Contact: (await import("../models/Contact.js")).default,
		Message: (await import("../models/Message.js")).default,
		Newsletter: (await import("../models/Newsletter.js")).default,
	};
	await m.Contact.insertMany([
		{ accountId: alice, newsletterId, email: "reader@example.com", status: "active" },
		{ accountId: bob, newsletterId: new mongoose.Types.ObjectId(), email: "reader@example.com", status: "active" },
	]);
});

after(async () => {
	await app.stop();
});

function joinContacts(lookup) {
	return m.Contact.aggregate([{ $match: { accountId: alice } }, { $lookup: { from: "contacts", as: "same", ...lookup } }]);
}

describe("joins into customer data", () => {
	test("a $lookup that doesn't name the account is refused", async () => {
		await assert.rejects(joinContacts({ localField: "email", foreignField: "email" }), /Contact \$lookup into contacts without an accountId/);
		await assert.rejects(
			joinContacts({ localField: "email", foreignField: "email", pipeline: [{ $match: { status: "active" } }] }),
			/without an accountId/
		);
		await assert.rejects(joinContacts({ pipeline: [{ $project: { email: 1 } }, { $match: { accountId: alice } }] }), /without an accountId/);
	});

	test("a $lookup on accountId, or whose pipeline starts with it, reads that account alone", async () => {
		const [byKey] = await joinContacts({ localField: "accountId", foreignField: "accountId" });
		assert.equal(byKey.same.length, 1);
		const [byMatch] = await joinContacts({ localField: "email", foreignField: "email", pipeline: [{ $match: { accountId: alice } }] });
		assert.equal(byMatch.same.length, 1);
	});

	test("a $lookup marked crossAccount runs, and the mark never reaches MongoDB", async () => {
		const pipeline = [{ $match: { accountId: alice } }, { $lookup: { crossAccount: true, from: "contacts", localField: "email", foreignField: "email", as: "same" } }];
		const [row] = await m.Contact.aggregate(pipeline);
		assert.equal(row.same.length, 2);
		assert.equal(pipeline[1].$lookup.crossAccount, true, "the caller's pipeline is left as it was");
	});

	test("nested joins, $unionWith and $graphLookup are checked too", async () => {
		const unscoped = { $lookup: { from: "contacts", localField: "email", foreignField: "email", as: "same" } };
		await assert.rejects(m.Contact.aggregate([{ $match: { accountId: alice } }, { $facet: { all: [unscoped] } }]), /\$lookup into contacts/);
		await assert.rejects(
			joinContacts({ localField: "accountId", foreignField: "accountId", pipeline: [unscoped] }),
			/\$lookup into contacts without an accountId/
		);
		await assert.rejects(m.Contact.aggregate([{ $match: { accountId: alice } }, { $unionWith: "messages" }]), /\$unionWith into messages/);
		await assert.rejects(
			m.Contact.aggregate([
				{ $match: { accountId: alice } },
				{ $graphLookup: { from: "contacts", startWith: "$email", connectFromField: "email", connectToField: "email", as: "same" } },
			]),
			/\$graphLookup into contacts/
		);
		const [unioned] = await m.Contact.aggregate([
			{ $match: { accountId: alice } },
			{ $unionWith: { coll: "contacts", pipeline: [{ $match: { accountId: alice } }] } },
			{ $count: "count" },
		]);
		assert.equal(unioned.count, 2);
	});

	test("a collection no model names counts as customer data; crossAccount on the aggregation covers its joins", async () => {
		const users = { $lookup: { from: "users", localField: "accountId", foreignField: "_id", as: "owner" } };
		await assert.rejects(m.Contact.aggregate([{ $match: { accountId: alice } }, users]), /\$lookup into users/);
		const rows = await m.Contact.aggregate([{ $match: { accountId: alice } }, users]).option({ crossAccount: true });
		assert.equal(rows.length, 1);
	});

	test("a join into data every account shares needs no account", async () => {
		const rows = await m.Contact.aggregate([
			{ $match: { accountId: alice } },
			{ $lookup: { from: m.Account.collection.collectionName, localField: "accountId", foreignField: "_id", as: "account" } },
		]);
		assert.equal(rows.length, 1);
	});

	test("models without accountScoped can't join customer data unscoped either", async () => {
		await assert.rejects(
			m.Account.aggregate([{ $lookup: { from: "contacts", localField: "_id", foreignField: "newsletterId", as: "contacts" } }]),
			/Account \$lookup into contacts without an accountId/
		);
		assert.deepEqual(await m.Account.aggregate([{ $lookup: { from: "contacts", localField: "_id", foreignField: "accountId", as: "contacts" } }]), []);
	});
});

describe("reads without a filter", () => {
	test("estimatedDocumentCount counts every account's: only with crossAccount", async () => {
		await assert.rejects(m.Contact.estimatedDocumentCount(), /Contact query without an accountId/);
		assert.equal(await m.Contact.estimatedDocumentCount().setOptions({ crossAccount: true }), 2);
	});

	test("a change stream sees every account's changes: only with crossAccount", async () => {
		assert.throws(() => m.Contact.watch(), /Contact change stream without crossAccount/);
		assert.throws(() => m.Contact.watch([{ $match: { "fullDocument.accountId": alice } }]), /without crossAccount/);
		const stream = m.Contact.watch([], { crossAccount: true });
		await stream.close();
	});
});

describe("every model guards its joins", () => {
	test("each model in models/ takes accountScoped or guardJoins", async () => {
		const directory = new URL("../models/", import.meta.url);
		const files = (await readdir(directory)).filter((file) => file.endsWith(".js"));
		const models = await Promise.all(files.map(async (file) => (await import(new URL(file, directory))).default));
		const unguarded = models
			.filter((model) => !model.schema.plugins.some(({ fn }) => fn === accountScoped || fn === guardJoins))
			.map((model) => model.modelName);
		assert.deepEqual(unguarded, [], `Add accountScoped, or guardJoins for data every account shares, to: ${unguarded.join(", ")}`);
	});
});
