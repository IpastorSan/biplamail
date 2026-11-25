import { cloneElement, isValidElement } from "react";

// renderToStaticMarkup can't wait for an async server component, like one that reads the request's locale (getT): this
// runs those it finds in the tree, in its children and its other props, and puts what they return in their place.
export async function resolveAsync(node) {
	if (Array.isArray(node)) return Promise.all(node.map(resolveAsync));
	if (!isValidElement(node)) return node;
	if (node.type?.constructor?.name === "AsyncFunction") return resolveAsync(await node.type(node.props));
	const props = await Promise.all(Object.entries(node.props).map(async ([key, value]) => [key, await resolveAsync(value)]));
	return cloneElement(node, Object.fromEntries(props));
}
