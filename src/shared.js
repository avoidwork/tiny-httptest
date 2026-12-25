/** Cookie jar store keyed by host:port. */
export const jar = new Map();
/** Captured header store keyed by header name. */
export const captured = new Map();
/** ETag store keyed by host:port:path. */
export const etags = new Map();

/**
 * Parses a set-cookie header value into a cookie object.
 * @param {string} value - The raw set-cookie header value.
 * @returns {Object} The parsed cookie with name, value, and attributes.
 */
export function parseCookie(value) {
	const parts = value.split(";");
	const [name, ...rest] = parts[0].split("=");
	const cookie = {
		name: name.trim(),
		value: rest.join("=").trim(),
		attributes: {},
	};

	for (const part of parts.slice(1)) {
		const [key, val] = part.split("=");
		cookie.attributes[key.trim().toLowerCase()] = (val || "").trim();
	}

	return cookie;
}

/**
 * Parses one or more set-cookie header values into an array of cookie objects.
 * @param {string|string[]} value - The set-cookie header value(s).
 * @returns {Object[]} The parsed cookies.
 */
export function parseCookies(value) {
	const values = Array.isArray(value) ? value : [value];

	return values.filter((v) => typeof v === "string" && v.length > 0).map(parseCookie);
}
