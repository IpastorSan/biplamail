"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { countSegment, deleteSegment, getContactOptions, saveSegment } from "@/app/(app)/contacts/actions";
import InputDate from "@/components/InputDate";
import LinkHelp from "@/components/LinkHelp";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectSeparator,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useLocale, useT } from "@/lib/i18n/client";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { createSegmentText } from "@/lib/segment-text";
import {
	CONTACT_SOURCES,
	MAX_SEGMENT_CONDITIONS,
	MAX_SEGMENT_NAME,
	SEGMENT_FIELDS,
	SEGMENT_MATCHES,
	checkSegmentRules,
	getSegmentField,
} from "@/lib/segments";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const COUNT_DELAY_MS = 350;
const OTHER_SOURCE = "__other";

// The segment editor: a name, conditions met all or any, and how many active contacts they pick now. Saved, it shows
// the segment's contacts; the send step and the editor's sections pass onSaved(id, name) to pick it instead. segment:
// { id, name, match, conditions, contacts } to edit one.
export default function DialogSegment({ newsletterId, segment = null, trigger, open, onOpenChange, onSaved }) {
	const [isOpenHere, setIsOpenHere] = useState(false);
	const isOpen = open ?? isOpenHere;
	const setIsOpen = onOpenChange ?? setIsOpenHere;

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			{trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
			<DialogContent className="gap-5 sm:max-w-xl">
				<FormSegment
					newsletterId={newsletterId}
					segment={segment}
					onSaved={(id, name) => {
						setIsOpen(false);
						onSaved?.(id, name);
					}}
					isPicking={Boolean(onSaved)}
					onDeleted={() => setIsOpen(false)}
				/>
			</DialogContent>
		</Dialog>
	);
}

function FormSegment({ newsletterId, segment, onSaved, isPicking, onDeleted }) {
	const router = useRouter();
	const t = useT("contacts.dialogSegment");
	const tRules = useT("contacts.segmentRules");
	const intlLocale = INTL_LOCALES[useLocale()];
	const { presets } = useMemo(() => createSegmentText(tRules, intlLocale), [tRules, intlLocale]);
	const [name, setName] = useState(segment?.name ?? "");
	const [draft, setDraft] = useState(() => ({
		match: segment?.match ?? "all",
		conditions: (segment?.conditions ?? []).map(withKey),
	}));
	const [count, setCount] = useState(segment?.contacts ?? null);
	const [isCounting, startCounting] = useTransition();
	const [isSaving, startSaving] = useTransition();
	const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
	// The account's own fields and the newsletter's tags, read as the editor opens.
	const [options, setOptions] = useState(null);
	const fields = options?.fields ?? [];
	const tags = options?.tags.map(({ name: tag }) => tag) ?? [];
	const countTimer = useRef(null);
	const countRequest = useRef(0);
	const { rules } = checkSegmentRules(draft, { fields });
	const canSave = Boolean(rules && name.trim()) && !isSaving;
	const isWaitingForFields = !options && draft.conditions.some(({ field }) => field.startsWith("fields."));

	useEffect(() => () => clearTimeout(countTimer.current), []);

	useEffect(() => {
		let isCurrent = true;
		getContactOptions(newsletterId).then((result) => isCurrent && setOptions(result?.error ? { fields: [], tags: [] } : result));
		return () => {
			isCurrent = false;
		};
	}, [newsletterId]);

	// Counted a moment after the last change, and only the latest answer shows.
	function update(next) {
		setDraft(next);
		clearTimeout(countTimer.current);
		const checked = checkSegmentRules(next, { fields }).rules;
		if (!checked) return;
		countTimer.current = setTimeout(() => {
			const request = ++countRequest.current;
			startCounting(async () => {
				const result = await countSegment({ newsletterId, ...checked });
				if (request === countRequest.current) setCount(result?.error ? null : result.contacts);
			});
		}, COUNT_DELAY_MS);
	}

	function applyPreset(preset) {
		setName((current) => (current.trim() && !presets.some((item) => item.name === current) ? current : preset.name));
		update({ match: preset.match, conditions: preset.conditions.map(withKey) });
	}

	function changeCondition(key, change) {
		update({ ...draft, conditions: draft.conditions.map((condition) => (condition.key === key ? change(condition) : condition)) });
	}

	function save(event) {
		event.preventDefault();
		if (!canSave) return;
		startSaving(async () => {
			const result = await saveSegment(segment?.id ?? null, { newsletterId, name: name.trim(), ...rules });
			if (result?.error) return void toast.error(result.error);
			toast.success(t(segment ? "saved" : "created"));
			onSaved(result.id, name.trim());
			if (!isPicking) router.push(`/contacts/segments/${result.id}`, { scroll: false });
		});
	}

	function remove() {
		if (!isConfirmingDelete) return setIsConfirmingDelete(true);
		startSaving(async () => {
			const result = await deleteSegment(segment.id);
			if (result?.error) return void toast.error(result.error);
			toast.success(t("deleted"));
			onDeleted();
			router.replace("/contacts/segments", { scroll: false });
		});
	}

	return (
		<form onSubmit={save} className="flex flex-col gap-5">
			<DialogHeader>
				<DialogTitle>{t(segment ? "editTitle" : "newTitle")}</DialogTitle>
				<DialogDescription className="text-pretty">
					{t("description")} <LinkHelp article="contacts" section="segments" />
				</DialogDescription>
			</DialogHeader>

			<input
				value={name}
				onChange={(event) => setName(event.target.value)}
				maxLength={MAX_SEGMENT_NAME}
				placeholder={t("name")}
				aria-label={t("name")}
				className="h-10 rounded-lg bg-muted/60 px-3 text-base font-medium outline-none transition-shadow duration-150 placeholder:font-normal placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
			/>

			{!segment && draft.conditions.length === 0 && (
				<div className="flex flex-wrap items-center gap-2">
					{presets.map((preset) => (
						<button
							key={preset.name}
							type="button"
							onClick={() => applyPreset(preset)}
							className="h-8 rounded-full px-3 text-sm shadow-border outline-none transition-[background-color,scale] duration-150 ease-out hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.96]"
						>
							{preset.name}
						</button>
					))}
				</div>
			)}

			<div className="flex flex-col gap-2">
				{draft.conditions.length > 1 && <ToggleMatch value={draft.match} onChange={(match) => update({ ...draft, match })} />}
				{isWaitingForFields ? (
					<Skeleton className="h-10 w-full rounded-xl" />
				) : (
					draft.conditions.length > 0 && (
						<ul className="flex flex-col gap-2">
							{draft.conditions.map((condition) => (
								<RowCondition
									key={condition.key}
									condition={condition}
									fields={fields}
									tags={tags}
									onChange={(change) => changeCondition(condition.key, change)}
									onRemove={() => update({ ...draft, conditions: draft.conditions.filter(({ key }) => key !== condition.key) })}
								/>
							))}
						</ul>
					)
				)}
				<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<Button
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => update({ ...draft, conditions: [...draft.conditions, withKey(NEW_CONDITION)] })}
						disabled={draft.conditions.length >= MAX_SEGMENT_CONDITIONS}
						className="text-muted-foreground"
					>
						<Plus data-icon="inline-start" />
						{t("addCondition")}
					</Button>
					{rules && <TextMatchCount count={count} isCounting={isCounting} />}
				</div>
			</div>

			<DialogFooter className="sm:justify-between">
				{segment ? (
					<Button
						type="button"
						variant="ghost"
						onClick={remove}
						onBlur={() => setIsConfirmingDelete(false)}
						disabled={isSaving}
						className="text-destructive hover:bg-destructive/10 hover:text-destructive"
					>
						{t(isConfirmingDelete ? "confirmDelete" : "delete")}
					</Button>
				) : (
					<span />
				)}
				<div className="flex flex-col-reverse gap-2 sm:flex-row">
					<DialogClose asChild>
						<Button type="button" variant="outline">
							{t("cancel")}
						</Button>
					</DialogClose>
					<Button type="submit" disabled={!canSave} className="min-w-20">
						{isSaving ? <Loader2 className="animate-spin" /> : t("save")}
					</Button>
				</div>
			</DialogFooter>
		</form>
	);
}

// Until the first count, a placeholder the size of the number; then the last count, dimmed while the next one comes. A
// failed count shows nothing.
function TextMatchCount({ count, isCounting }) {
	const t = useT("contacts.dialogSegment");
	const { formatNumber } = useFormat();
	if (count === null && !isCounting) return null;
	return (
		<p
			aria-live="polite"
			className={cn(
				"text-sm text-muted-foreground tabular-nums transition-opacity duration-150 animate-enter",
				isCounting && count !== null && "opacity-50"
			)}
		>
			{count === null ? (
				<>
					<span
						aria-hidden="true"
						className="inline-block h-3 w-7 animate-pulse rounded-sm bg-foreground/10 align-[-0.05em] motion-reduce:animate-none"
					/>
					{t.rich("counting", { hidden: (chunks) => <span className="sr-only">{chunks}</span> })}
				</>
			) : count === 0 ? (
				t("noMatch")
			) : (
				t.rich("matchCount", {
					count,
					formatted: formatNumber(count),
					strong: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
				})
			)}
		</p>
	);
}

// With one condition, all and any pick the same contacts, so it only shows from two.
function ToggleMatch({ value, onChange }) {
	const t = useT("contacts.dialogSegment");
	return (
		<div role="radiogroup" aria-label={t("match")} className="flex gap-1 self-start rounded-lg bg-muted p-0.5 animate-enter">
			{SEGMENT_MATCHES.map((id) => (
				<button
					key={id}
					type="button"
					role="radio"
					aria-checked={value === id}
					onClick={() => onChange(id)}
					className={cn(
						"h-7 rounded-md px-2.5 text-sm outline-none transition-[background-color,color,box-shadow] duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
						value === id ? "bg-background font-medium text-foreground shadow-border" : "text-muted-foreground hover:text-foreground"
					)}
				>
					{t(`matches.${id}`)}
				</button>
			))}
		</div>
	);
}

// fields: the account's own, after the built-in ones; tags: the newsletter's tag names, offered for tag conditions.
function RowCondition({ condition, fields, tags, onChange, onRemove }) {
	const t = useT("contacts.dialogSegment");
	const tRules = useT("contacts.segmentRules");
	const field = getSegmentField(condition.field, fields);
	// A built-in field's words are the page's language's; the account's own fields' ops are by type.
	const opsKey = field?.type ? `customOps.${field.type}` : `ops.${condition.field}`;
	const removeButton = (
		<Button type="button" variant="ghost" size="icon-sm" aria-label={t("removeCondition")} onClick={onRemove} className="shrink-0 text-muted-foreground">
			<X />
		</Button>
	);
	// A field the account no longer has: the segment keeps the condition until it's removed.
	if (!field) {
		return (
			<li className="flex items-center gap-1.5 rounded-xl bg-muted/50 py-1.5 pr-1.5 pl-3 text-sm text-muted-foreground animate-enter">
				<span className="min-w-0 flex-1 truncate">{condition.field}</span>
				{removeButton}
			</li>
		);
	}
	const op = field.ops[condition.op];
	const isInvalid = Boolean(op?.value) && Boolean(checkSegmentRules({ conditions: [condition] }, { fields }).problem);

	return (
		<li className="flex items-start gap-1.5 rounded-xl bg-muted/50 p-1.5 animate-enter">
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
				<Select value={condition.field} onValueChange={(value) => onChange(() => withKey(startCondition(value, fields, tags), condition.key))}>
					<SelectTrigger size="sm" aria-label={t("condition")} className="bg-background font-medium">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{Object.keys(SEGMENT_FIELDS).map((value) => (
							<SelectItem key={value} value={value}>
								{tRules(`fields.${value}`)}
							</SelectItem>
						))}
						{fields.length > 0 && (
							<>
								<SelectSeparator />
								<SelectGroup>
									<SelectLabel>{t("yourFields")}</SelectLabel>
									{fields.map(({ key, label }) => (
										<SelectItem key={key} value={`fields.${key}`}>
											{label}
										</SelectItem>
									))}
								</SelectGroup>
							</>
						)}
					</SelectContent>
				</Select>
				<Select value={condition.op} onValueChange={(value) => onChange((current) => changeOp(current, value, fields, tags))}>
					<SelectTrigger size="sm" aria-label={t("comparison")} className="bg-background">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{Object.keys(field.ops).map((value) => (
							<SelectItem key={value} value={value}>
								{tRules(`${opsKey}.${value}`)}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				{op?.value && (
					<InputValue
						type={op.value}
						op={condition.op}
						value={condition.value}
						unit={op.unit && tRules(`units.${UNIT_KEYS[op.unit]}`)}
						tags={tags}
						isInvalid={isInvalid}
						onChange={(value) => onChange((current) => ({ ...current, value }))}
					/>
				)}
			</div>
			{removeButton}
		</li>
	);
}

function InputValue({ type, op, value, unit, tags = [], isInvalid, onChange }) {
	const t = useT("contacts.dialogSegment");
	const tSource = useT("contacts.sources");
	const inputId = useId();
	const listId = useId();
	const inputClass = cn(
		"h-7 rounded-md bg-background px-2 text-sm shadow-border outline-none transition-shadow duration-150 focus-visible:ring-3 focus-visible:ring-ring/50",
		isInvalid && "ring-2 ring-destructive/40"
	);

	if (type === "tag") {
		return (
			<>
				<input
					value={value ?? ""}
					onChange={(event) => onChange(event.target.value)}
					list={tags.length > 0 ? listId : undefined}
					placeholder="vip"
					aria-label={t("tag")}
					aria-invalid={isInvalid || undefined}
					maxLength={40}
					className={cn(inputClass, "w-36 [&::-webkit-calendar-picker-indicator]:hidden")}
				/>
				{tags.length > 0 && (
					<datalist id={listId}>
						{tags.map((tag) => (
							<option key={tag} value={tag} />
						))}
					</datalist>
				)}
			</>
		);
	}

	if (type === "source") {
		const isOther = !CONTACT_SOURCES[value];
		return (
			<>
				<Select value={isOther ? OTHER_SOURCE : value} onValueChange={(next) => onChange(next === OTHER_SOURCE ? "" : next)}>
					<SelectTrigger size="sm" aria-label={t("source")} className="bg-background">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{Object.keys(CONTACT_SOURCES).map((source) => (
							<SelectItem key={source} value={source}>
								{tSource(source)}
							</SelectItem>
						))}
						<SelectItem value={OTHER_SOURCE}>{t("otherSource")}</SelectItem>
					</SelectContent>
				</Select>
				{isOther && (
					<input
						value={value}
						onChange={(event) => onChange(event.target.value)}
						placeholder="podcast"
						aria-label={t("sourceName")}
						autoFocus
						className={cn(inputClass, "w-32")}
					/>
				)}
			</>
		);
	}

	if (type === "date") {
		return (
			<InputDate
				size="sm"
				value={value ?? ""}
				onChange={onChange}
				isClearable={false}
				aria-label={t("date")}
				aria-invalid={isInvalid || undefined}
				className="w-36 bg-background"
			/>
		);
	}

	return (
		<label htmlFor={inputId} className="flex items-center gap-1.5 text-sm text-muted-foreground">
			<input
				id={inputId}
				type={type === "text" ? "text" : "number"}
				min={type === "days" || type === "count" ? 1 : undefined}
				step={type === "number" ? "any" : undefined}
				inputMode={type === "days" || type === "count" ? "numeric" : type === "number" ? "decimal" : undefined}
				value={value ?? ""}
				onChange={(event) => onChange(event.target.value)}
				placeholder={type === "text" ? (op === "ends_with" ? "@company.com" : t("textPlaceholder")) : undefined}
				aria-invalid={isInvalid || undefined}
				aria-label={unit ? undefined : t("value")}
				className={cn(
					inputClass,
					"text-foreground tabular-nums",
					type === "text" ? "w-40" : type === "number" ? "w-24" : "w-16"
				)}
			/>
			{unit}
		</label>
	);
}

// A field's first op, with the value its kind of input starts at.
function startCondition(name, fields, tags) {
	const [op, { value }] = Object.entries(getSegmentField(name, fields).ops)[0];
	return { field: name, op, ...(value && { value: startValue(value, tags) }) };
}

// The value stays when the new op takes the same kind. The select reports "" while its options change with the field.
function changeOp(condition, op, fields, tags) {
	const { ops } = getSegmentField(condition.field, fields);
	if (!Object.hasOwn(ops, op)) return condition;
	const kind = ops[op].value;
	if (!kind) return { key: condition.key, field: condition.field, op };
	return { ...condition, op, value: ops[condition.op]?.value === kind ? condition.value : startValue(kind, tags) };
}

// A tag condition starts on the most used tag.
function startValue(kind, tags = []) {
	if (kind === "date") return new Date().toISOString().slice(0, 10);
	if (kind === "tag") return tags[0] ?? "";
	return START_VALUES[kind];
}

function withKey(condition, key = crypto.randomUUID()) {
	return { ...condition, key };
}

const START_VALUES = { days: 30, count: 3, source: "website", text: "", number: 0 };
const NEW_CONDITION = { field: "opened", op: "within", value: 30 };
// lib/segments.js's units, as keys of contacts.segmentRules.units.
const UNIT_KEYS = { days: "days", "issues in a row": "issuesInRow", "days ago": "daysAgo" };
