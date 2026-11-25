// A text for an account's owner: a message of the owner group in messages/<locale>/emails.json and its values, said in
// their language by lib/owner-i18n.js translateOwnerText. Values are kept as data, so the text can be stored and said
// later in any language: strings print as they are (a reason someone typed, a provider's error), numbers and dates in
// the language's format, and a value can be another text, or false for none. No imports: client code builds them too.
export function ownerText(id, values) {
	return values ? { id, values } : { id };
}
