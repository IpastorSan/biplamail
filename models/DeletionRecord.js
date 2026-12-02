import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";

// What stays of a deleted account (lib/deletion-records.js): its owner's email as a keyed hash, so the same email
// signing up again can be noticed, and the dates. Nothing the account held. Stripe keeps its own billing history.
const deletionRecordSchema = new mongoose.Schema({
	emailHash: { type: String, required: true, index: true },
	accountCreatedAt: { type: Date },
	requestedAt: { type: Date, required: true },
	purgedAt: { type: Date },
});

deletionRecordSchema.plugin(accountScoped);
deletionRecordSchema.index({ accountId: 1 }, { unique: true });

export default mongoose.models.DeletionRecord || mongoose.model("DeletionRecord", deletionRecordSchema);
