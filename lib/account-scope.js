import mongoose from "mongoose";

// Customer data always belongs to one account, and every query on it has to name the account: one
// without accountId throws instead of reading or changing another account's data. Webhooks, jobs and
// public links that find a document by a signed or unique key say so with { crossAccount: true }.
// estimatedDocumentCount can't take a filter: it counts every account's, so only with crossAccount.
const QUERY_HOOKS = [
	"countDocuments",
	"deleteMany",
	"deleteOne",
	"distinct",
	"estimatedDocumentCount",
	"find",
	"findOne",
	"findOneAndDelete",
	"findOneAndReplace",
	"findOneAndUpdate",
	"replaceOne",
	"updateMany",
	"updateOne",
];
const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function isAccountId(value) {
	return value instanceof mongoose.Types.ObjectId || (typeof value === "string" && OBJECT_ID_PATTERN.test(value));
}

function assertScoped(modelName, filter, options) {
	if (options?.crossAccount || isAccountId(filter?.accountId)) return;
	throw new Error(`${modelName} query without an accountId`);
}

function startsWithAccount(pipeline) {
	return isAccountId(pipeline?.[0]?.$match?.accountId);
}

function readJoin(name, spec) {
	if (name === "$lookup") {
		const { crossAccount, ...stage } = spec;
		return { stage, from: stage.from, pipeline: stage.pipeline, isScoped: crossAccount === true || stage.foreignField === "accountId" || startsWithAccount(stage.pipeline) };
	}
	if (name === "$unionWith") {
		const stage = typeof spec === "string" ? { coll: spec } : spec;
		return { stage, from: stage.coll, pipeline: stage.pipeline, isScoped: startsWithAccount(stage.pipeline) };
	}
	if (name === "$graphLookup") return { stage: spec, from: spec.from, isScoped: isAccountId(spec.restrictSearchWithMatch?.accountId) };
	return null;
}

// A collection no model names, like Better Auth's, counts as customer data: the guard can't tell what it holds.
function holdsAccountData(models, collectionName) {
	const model = Object.values(models).find((candidate) => candidate.collection.collectionName === collectionName);
	return !model || model.schema.plugins.some(({ fn }) => fn === accountScoped);
}

// $lookup, $unionWith and $graphLookup read another collection, which the first $match doesn't scope. One into customer
// data joins on accountId or starts its own pipeline with a $match on it. A $lookup scoped by its join key alone, say
// the contacts of the account's own newsletters by their id, says so with crossAccount: true in the stage, which comes
// off before MongoDB sees it. The pipeline as it's sent; a join it refuses throws unless enforce is off.
function checkJoins(modelName, pipeline, models, enforce) {
	return pipeline.map((stage) => {
		const [name, spec] = Object.entries(stage)[0] ?? [];
		if (name === "$facet") {
			return { $facet: Object.fromEntries(Object.entries(spec).map(([key, sub]) => [key, checkJoins(modelName, sub, models, enforce)])) };
		}
		const join = spec && readJoin(name, spec);
		if (!join) return stage;
		if (enforce && join.from && !join.isScoped && holdsAccountData(models, join.from)) {
			throw new Error(`${modelName} ${name} into ${join.from} without an accountId`);
		}
		const inner = join.pipeline && { pipeline: checkJoins(modelName, join.pipeline, models, enforce) };
		return { [name]: { ...join.stage, ...inner } };
	});
}

function guardPipeline(aggregate, enforce) {
	const pipeline = aggregate.pipeline();
	const model = aggregate.model();
	pipeline.splice(0, pipeline.length, ...checkJoins(model.modelName, pipeline, model.db.models, enforce));
}

// For the models without accountScoped: their aggregations can't join customer data unscoped either.
export function guardJoins(schema) {
	schema.pre("aggregate", function () {
		guardPipeline(this, !this.options?.crossAccount);
	});
}

export function accountScoped(schema) {
	schema.add({
		accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, immutable: true },
	});
	schema.pre(QUERY_HOOKS, function () {
		assertScoped(this.model.modelName, this.getFilter(), this.getOptions());
	});
	// crossAccount on the aggregation covers its joins too.
	schema.pre("aggregate", function () {
		assertScoped(this.model().modelName, this.pipeline()[0]?.$match, this.options);
		guardPipeline(this, !this.options?.crossAccount);
	});
	// A change stream has no filter to check: it sees every account's changes.
	schema.static("watch", function (pipeline, options = {}) {
		const { crossAccount, ...rest } = options;
		if (!crossAccount) throw new Error(`${this.modelName} change stream without crossAccount`);
		return mongoose.Model.watch.call(this, pipeline, rest);
	});
	schema.pre("bulkWrite", function (operations) {
		for (const operation of operations) {
			const [type, body] = Object.entries(operation)[0];
			if (type !== "insertOne") assertScoped(this.modelName, body?.filter);
		}
	});
}

// An ObjectId either way: aggregation stages don't cast strings.
export function scoped(account, filter = {}) {
	const accountId = account?._id ?? account;
	if (!isAccountId(accountId)) throw new Error("No account to scope the query to");
	return { ...filter, accountId: new mongoose.Types.ObjectId(String(accountId)) };
}

// A member of a newsletter's team (models/TeamMember.js) works in the owner's account, on that newsletter alone: the
// account they open carries their access, { newsletterId, role, memberId }. The owner's own carries none.
export function withTeamAccess(account, { newsletterId, role, memberId }) {
	return { ...account, teamAccess: { newsletterId: String(newsletterId), role, memberId: String(memberId) } };
}

export function getTeamAccess(account) {
	return account?.teamAccess ?? null;
}

// scoped, and for a team member, their newsletter's data only, so an ID of another newsletter's campaign, contact,
// segment or import finds nothing. field: where the data names its newsletter, _id for the newsletters themselves.
export function scopedNewsletter(account, filter = {}, field = "newsletterId") {
	const scope = scoped(account, filter);
	const newsletterId = getTeamAccess(account)?.newsletterId;
	if (!newsletterId) return scope;
	return { ...scope, $and: [...(scope.$and ?? []), { [field]: new mongoose.Types.ObjectId(newsletterId) }] };
}
