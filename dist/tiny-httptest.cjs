/**
 * tiny-httptest
 *
 * @copyright 2026 Jason Mulligan <jason.mulligan@avoidwork.com>
 * @license BSD-3-Clause
 * @version 4.0.13
 */
'use strict';

var http = require('node:http');
var https = require('node:https');
var zlib = require('node:zlib');
var node_url = require('node:url');
var tinyCoerce = require('tiny-coerce');
var module$1 = require('module');

var _documentCurrentScript = typeof document !== 'undefined' ? document.currentScript : null;
var _isNode = typeof document === 'undefined' || (typeof module === 'object' && module !== null && typeof module.require === 'function');
/** Matches the GET, HEAD, OPTIONS allow header. */
/** Matches the content-type header in a comma-separated list. */
const headersContentType = /(, )?content-type(, )?/;
/** Matches JSON or JavaScript content types. */
const maybeJsonHeader =
	/^(application\/(json|(x-)?javascript)|text\/(javascript|x-javascript|x-json))/;
/** Matches any non-empty value. */
const notEmpty = /\w+/;
/** Matches a quoted string. */
const quoted = /^".*"$/;

const require$1 = module$1.createRequire((_isNode ? require('u' + 'rl').pathToFileURL(__filename).href : (_documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === 'SCRIPT' && _documentCurrentScript.src || new URL('tiny-httptest.cjs', document.baseURI).href)));
const pkg = require$1("../package.json");
const { homepage, version } = pkg;

/** HTTP response status key. */
const STATUS = "status";
/** HTTP response body key. */
const BODY = "body";
/** HTTP response headers key. */
const HEADERS = "headers";
/** HTTP response header key. */
const HEADER = "header";
/** Expected values key. */
const VALUES = "values";
/** Expected cookies key. */
const COOKIES = "cookies";
/** Cookie type. */
const COOKIE = "cookie";
/** Empty string. */
const EMPTY = "";
/** User-Agent header name. */
const USER_AGENT = "user-agent";
/** User-Agent header value. */
const USER_AGENT_VALUE = `tiny-httptest bot/${version} (${homepage})`;
/** Application JSON content type. */
const APPLICATION_JSON = "application/json";
/** Boolean true string. */
const TRUE = "true";
/** Access-Control-Allow-Origin header name. */
const ACCESS_CONTROL_ALLOW_ORIGIN = "access-control-allow-origin";
/** Access-Control-Request-Headers header name. */
const ACCESS_CONTROL_REQUEST_HEADERS = "access-control-request-headers";
/** Access-Control-Allow-Headers header name. */
const ACCESS_CONTROL_ALLOW_HEADERS = "access-control-allow-headers";
/** Access-Control-Allow-Credentials header name. */
const ACCESS_CONTROL_ALLOW_CREDENTIALS = "access-control-allow-credentials";
/** Access-Control-Expose-Headers header name. */
const ACCESS_CONTROL_EXPOSE_HEADERS = "access-control-expose-headers";
/** Content-Type header name. */
const CONTENT_TYPE = "content-type";
/** OPTIONS HTTP method. */
const OPTIONS = "OPTIONS";
/** If-None-Match header name. */
const IF_NONE_MATCH = "if-none-match";
/** Set-Cookie header name. */
const SET_COOKIE = "set-cookie";
/** URL delimiter. */
const DELIMITER = ":";
/** HTTP protocol. */
const HTTP = "http";
/** UTF-8 encoding. */
const UTF8 = "utf8";
/** Data event name. */
const DATA = "data";
/** End event name. */
const END = "end";
/** Error event name. */
const ERROR = "error";
/** String type. */
const STRING = "string";
/** Content-Length header name. */
const CONTENT_LENGTH = "content-length";
/** Object type. */
const OBJECT = "object";
/** GET HTTP method. */
const GET = "GET";
/** Default request timeout in milliseconds. */
const TIMEOUT = 30000;
/** Default localhost URL. */
const LOCALHOST = "http://localhost";
/** Invalid HTTP method error message. */
const INVALID_HTTP_METHOD = "Invalid HTTP method";
/** Unexpected value error message template. */
const UNEXPECTED_TYPE_A_B = "Unexpected %TYPE: expected %A, received %B";
/** Type placeholder. */
const TYPE = "%TYPE";
/** A placeholder. */
const A = "%A";
/** B placeholder. */
const B = "%B";
/** Basic auth header template. */
const BASIC = "Basic %A";

/** Cookie jar store keyed by host:port. */
const jar = new Map();
/** Captured header store keyed by header name. */
const captured = new Map();
/** ETag store keyed by host:port:path. */
const etags = new Map();

/**
 * Parses a set-cookie header value into a cookie object.
 * @param {string} value - The raw set-cookie header value.
 * @returns {Object} The parsed cookie with name, value, and attributes.
 */
function parseCookie(value) {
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
function parseCookies(value) {
	const values = Array.isArray(value) ? value : [value];

	return values.filter((v) => typeof v === "string" && v.length > 0).map(parseCookie);
}

function deepEqual(a, b) {
	if (a === b) {
		return true;
	}

	if (a === null || b === null || typeof a !== OBJECT || typeof b !== OBJECT) {
		return false;
	}

	if (Array.isArray(a) !== Array.isArray(b)) {
		return false;
	}

	const aKeys = Object.keys(a),
		bKeys = Object.keys(b);

	if (aKeys.length !== bKeys.length) {
		return false;
	}

	for (const key of aKeys) {
		if (!Object.prototype.hasOwnProperty.call(b, key) || !deepEqual(a[key], b[key])) {
			return false;
		}
	}

	return true;
}

function contains(a, b) {
	if (a === b) {
		return true;
	}

	if (a === null || b === null || typeof a !== OBJECT || typeof b !== OBJECT) {
		return false;
	}

	if (Array.isArray(a) && Array.isArray(b)) {
		return a.every((item) => b.some((other) => contains(item, other)));
	}

	if (Array.isArray(a) || Array.isArray(b)) {
		return false;
	}

	for (const key of Object.keys(a)) {
		if (!Object.prototype.hasOwnProperty.call(b, key) || !contains(a[key], b[key])) {
			return false;
		}
	}

	return true;
}

function validateSchema(value, schema, path = "") {
	const errors = [];

	if (schema.type) {
		const type = Array.isArray(value) ? "array" : typeof value;

		if (type === "object" && value === null) {
			if (schema.type !== "null") {
				errors.push(`${path || "value"} expected ${schema.type}, received null`);
			}
		} else if (type !== schema.type) {
			errors.push(`${path || "value"} expected ${schema.type}, received ${type}`);
		}
	}

	if (schema.enum && !schema.enum.some((i) => deepEqual(i, value))) {
		errors.push(`${path || "value"} not in enum`);
	}

	if (schema.type === "object" && value && typeof value === OBJECT) {
		if (schema.required) {
			for (const key of schema.required) {
				if (!Object.prototype.hasOwnProperty.call(value, key)) {
					errors.push(`${path ? `${path}.` : ""}${key} is required`);
				}
			}
		}

		if (schema.properties) {
			for (const [key, sub] of Object.entries(schema.properties)) {
				if (Object.prototype.hasOwnProperty.call(value, key)) {
					errors.push(...validateSchema(value[key], sub, `${path ? `${path}.` : ""}${key}`));
				}
			}
		}
	}

	if (schema.type === "array" && Array.isArray(value) && schema.items) {
		for (let i = 0; i < value.length; i++) {
			errors.push(...validateSchema(value[i], schema.items, `${path}[${i}]`));
		}
	}

	return errors;
}

/**
 * HTTP test runner that captures cookies, headers, and etags for reuse.
 */
class HTTPTest {
	constructor(
		uri,
		method,
		headers,
		body,
		timeout,
		followRedirects = false,
		tls = {},
		agent = null,
		retry = 0,
		retryDelay = 0,
	) {
		const parsed = new node_url.URL(uri);

		this.body = EMPTY;
		this.capture = new Set();
		this.etag = false;
		this.expects = new Map();
		this.expects.set(STATUS, 0);
		this.expects.set(BODY, EMPTY);
		this.expects.set(HEADERS, new Map());
		this.expects.set(VALUES, new Map());
		this.expects.set(COOKIES, new Map());
		this.headers = {};
		this.options = {
			body: body,
			hostname: parsed.hostname,
			method: method,
			path: `${parsed.pathname}${parsed.search}`,
			port: parsed.port,
			protocol: parsed.protocol,
			headers: headers,
			timeout: timeout,
			...tls,
		};

		if (agent) {
			this.options.agent = agent;
		}

		this.followRedirects = followRedirects;
		this.redirects = 0;
		this.url = uri;

		this.options.headers[USER_AGENT] = USER_AGENT_VALUE;

		if (parsed.username.trim().length > 0) {
			this.options.auth = `${parsed.username}${DELIMITER}${parsed.password}`;
			this.options.headers.authorization = BASIC.replace(A, btoa(this.options.auth));
		}

		if (this.options.body) {
			this.send(this.options.body);
		}

		this.aborted = false;
		this.after = null;
		this.before = null;
		this.binaryBody = false;
		this.elapsed = 0;
		this.jar = false;
		this.req = null;
		this.res = null;
		this.retries = 0;
		this.retry = retry;
		this.retryDelay = retryDelay;
		this.reuse = new Set();
		this.start = 0;
		this.status = 0;
	}

	afterResponse(fn) {
		this.after = fn;

		return this;
	}

	beforeRequest(fn) {
		this.before = fn;

		return this;
	}

	captureHeader(name) {
		if (!this.capture.has(name)) {
			this.capture.add(name);
		}

		return this;
	}

	binary(state = true) {
		this.binaryBody = state;

		return this;
	}

	cookies(state = true) {
		this.jar = state;

		return this;
	}

	cors(arg, success = true) {
		const origin = arg || this.options.hostname;

		this.options.headers.origin = origin;
		this.options.headers[ACCESS_CONTROL_REQUEST_HEADERS] = CONTENT_TYPE;

		if (success) {
			this.expectHeader(ACCESS_CONTROL_ALLOW_ORIGIN, origin);
			this.expectHeader(ACCESS_CONTROL_ALLOW_CREDENTIALS, TRUE);

			if (this.options.method === OPTIONS) {
				this.expectHeader(ACCESS_CONTROL_ALLOW_HEADERS, headersContentType);
			} else {
				this.expectHeader(ACCESS_CONTROL_EXPOSE_HEADERS, headersContentType);
			}
		}

		return this;
	}

	end() {
		return new Promise((resolve, reject) => {
			const done = (err) => {
				if (err !== void 0) {
					reject(err);
				} else {
					try {
						this.process();

						if (this.after) {
							const after = this.after(this);

							if (after && typeof after.then === "function") {
								after.then(() => resolve(this), reject);
							} else {
								resolve(this);
							}
						} else {
							resolve(this);
						}
					} catch (e) {
						reject(e);
					}
				}
			};

			if (this.jar) {
				const cookies = jar.get(`${this.options.hostname}${DELIMITER}${this.options.port}`);

				if (cookies && cookies.length > 0) {
					this.options.headers.cookie = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
				}
			}

			if (this.etag) {
				const etag = etags.get(
					`${this.options.hostname}${DELIMITER}${this.options.port}${this.options.path}`,
				);

				if (etag) {
					this.options.headers[IF_NONE_MATCH] = etag;
				}
			}

			if (this.reuse.size > 0) {
				this.reuse.forEach((k) => {
					if (captured.has(k)) {
						this.options.headers[k] = captured.get(k);
					}
				});
			}

			this.request().then(() => done(), done);
		});
	}

	abort() {
		this.aborted = true;

		if (this.req) {
			this.req.destroy(new Error("Request aborted"));
		}

		return this;
	}

	etags(state = true) {
		this.etag = state;

		return this;
	}

	expectBody(value = notEmpty) {
		this.expects.set(BODY, value);

		return this;
	}

	expectBodyContains(value) {
		this.expects.set("bodyContains", value);

		return this;
	}

	expectCookie(name, value = notEmpty) {
		this.expects.get(COOKIES).set(name, value);

		return this;
	}

	expectHeader(name, value = notEmpty) {
		this.expects.get(HEADERS).set(name.toLowerCase(), value);

		return this;
	}

	expectJson() {
		this.options.headers.accept = APPLICATION_JSON;

		return this.expectHeader(CONTENT_TYPE, maybeJsonHeader);
	}

	expectStatus(value = 200) {
		this.expects.set(STATUS, value);

		return this;
	}

	expectResponseTime(maxMs) {
		this.expects.set("responseTime", (v) => v <= maxMs);

		return this;
	}

	expectResponseTimeRange(min, max) {
		this.expects.set("responseTime", (v) => v >= min && v <= max);

		return this;
	}

	expectStatusRange(min, max) {
		this.expects.set(STATUS, (v) => v >= min && v <= max);

		return this;
	}

	expectRedirect(location) {
		this.expects.set(STATUS, (v) => v >= 300 && v < 400);

		if (location !== undefined) {
			this.expectHeader("location", location);
		}

		return this;
	}

	expectValue(name, value) {
		this.expectJson();
		this.expects.get(VALUES).set(name, value);

		return this;
	}

	expectSchema(schema) {
		this.expectJson();
		this.expects.set("schema", schema);

		return this;
	}

	getPath(arg) {
		const parts = arg
			.replace(/\[(\d+)\]/g, ".$1")
			.split(".")
			.filter((i) => i.length > 0);
		let result = this.body;

		for (const part of parts) {
			if (result === null || result === undefined || typeof result !== OBJECT) {
				return undefined;
			}

			result = result[part];
		}

		return result;
	}

	json(arg = undefined) {
		this.options.headers[CONTENT_TYPE] = APPLICATION_JSON;

		if (arg !== undefined) {
			this.send(arg);
		}

		return this.expectJson();
	}

	process() {
		const body = this.expects.get(BODY),
			status = this.expects.get(STATUS);

		this.elapsed = Date.now() - this.start;
		this.headers = this.res.headers;
		this.status = this.res.statusCode;

		if (status) {
			this.test(status, this.status, this.warning(STATUS, status, this.status));
		}

		const responseTime = this.expects.get("responseTime");

		if (responseTime) {
			this.test(
				responseTime,
				this.elapsed,
				this.warning("response time", responseTime, this.elapsed),
			);
		}

		if (this.status >= 400) {
			this.expects.get(HEADERS).delete(ACCESS_CONTROL_ALLOW_ORIGIN);
			this.expects.get(HEADERS).delete(ACCESS_CONTROL_REQUEST_HEADERS);
			this.expects.get(HEADERS).delete(ACCESS_CONTROL_ALLOW_HEADERS);
			this.expects.get(HEADERS).delete(ACCESS_CONTROL_ALLOW_CREDENTIALS);
			this.expects.get(HEADERS).delete(ACCESS_CONTROL_EXPOSE_HEADERS);
		}

		this.expects
			.get(HEADERS)
			.forEach((v, k) =>
				this.test(v, this.headers[k], this.warning(`${HEADER} "${k}"`, v, tinyCoerce.coerce(this.headers[k]))),
			);

		if (
			!this.binaryBody &&
			this.body &&
			maybeJsonHeader.test(this.headers[CONTENT_TYPE] || EMPTY)
		) {
			try {
				this.body = JSON.parse(this.body);
			} catch {
			}
		}

		if (body) {
			this.test(body, this.body, this.warning(BODY, body, this.body));
		}

		const bodyContains = this.expects.get("bodyContains");

		if (bodyContains) {
			this.test(
				(actual) => contains(bodyContains, actual),
				this.body,
				this.warning(BODY, bodyContains, this.body),
			);
		}

		this.expects
			.get(VALUES)
			.forEach((v, k) => this.test(v, this.getPath(k), this.warning(BODY, v, this.getPath(k))));

		const cookies = this.expects.get(COOKIES);

		if (cookies.size > 0) {
			const parsed = parseCookies(this.headers[SET_COOKIE] || EMPTY);

			cookies.forEach((v, k) => {
				const cookie = parsed.find((c) => c.name === k);

				this.test(
					v,
					cookie ? cookie.value : undefined,
					this.warning(COOKIE, v, cookie ? cookie.value : undefined),
				);
			});
		}

		const schema = this.expects.get("schema");

		if (schema) {
			const errors = validateSchema(this.body, schema);

			if (errors.length > 0) {
				throw new Error(`Schema validation failed: ${errors.join(", ")}`);
			}
		}

		if (this.capture.size > 0) {
			this.capture.forEach((k) => {
				if (this.headers[k] !== undefined) {
					captured.set(k, this.headers[k]);
				}
			});
		}

		if (this.jar && this.headers[SET_COOKIE]) {
			jar.set(
				this.options.hostname + DELIMITER + this.options.port,
				parseCookies(this.headers[SET_COOKIE]),
			);
		}

		if (this.etag && this.headers.etag) {
			etags.set(
				this.options.hostname + DELIMITER + this.options.port + this.options.path,
				this.headers.etag,
			);
		}

		return this;
	}

	request() {
		return new Promise((resolve, reject) => {
			const attempt = () => {
				this.start = Date.now();
				const before = this.before ? this.before(this.options) : null;

				if (before && typeof before.then === "function") {
					before.then(() => this.requestOnce(resolve, reject), reject);
				} else {
					this.requestOnce(resolve, reject);
				}
			};

			attempt();
		});
	}

	requestOnce(resolve, reject) {
		this.req = (this.options.protocol === `${HTTP}${DELIMITER}` ? http : https).request(
			this.options,
			(res) => {
				this.res = res;
				const encoding = res.headers["content-encoding"];
				const chunks = [];

				res.on(DATA, (chunk) => {
					chunks.push(chunk);
				});

				res.on(END, () => {
					const status = res.statusCode,
						location = res.headers.location;

					if (this.followRedirects && status >= 300 && status < 400 && location) {
						if (this.redirects >= 10) {
							reject(new Error("Too many redirects"));
							return;
						}

						this.redirects++;
						const next = new node_url.URL(location, this.url);
						this.url = next.toString();
						this.options.hostname = next.hostname;
						this.options.port = next.port;
						this.options.path = `${next.pathname}${next.search}`;
						this.options.protocol = next.protocol;
						this.body = EMPTY;
						this.request().then(resolve, reject);
						return;
					}

					if (this.retry && status >= 500 && this.retries < this.retry) {
						this.retries++;
						setTimeout(() => this.request().then(resolve, reject), this.retryDelay);
						return;
					}

					let body = Buffer.concat(chunks);

					if (encoding === "gzip") {
						body = zlib.gunzipSync(body);
					} else if (encoding === "deflate") {
						body = zlib.inflateSync(body);
					} else if (encoding === "br") {
						body = zlib.brotliDecompressSync(body);
					}

					this.body = this.binaryBody ? body : body.toString(UTF8);
					resolve();
				});
			},
		);

		this.req.on(ERROR, (err) => {
			if (this.aborted) {
				reject(err);
			} else if (this.retry && this.retries < this.retry) {
				this.retries++;
				setTimeout(() => this.request().then(resolve, reject), this.retryDelay);
			} else {
				reject(err);
			}
		});

		if (this.options.body) {
			this.req.write(this.options.body);
		}

		this.req.end();
	}

	reuseHeader(name) {
		if (!this.reuse.has(name)) {
			this.reuse.add(name);
		}

		return this;
	}

	send(arg) {
		const type = typeof arg;
		let body = arg;

		if (type !== STRING) {
			try {
				body = JSON.stringify(body, null, 0);

				if (!this.options.headers[CONTENT_TYPE]) {
					this.options.headers[CONTENT_TYPE] = APPLICATION_JSON;
				}
			} catch {
			}
		} else if (quoted.test(body) === false) {
			try {
				body = JSON.stringify(body);
			} catch {
			}
		}

		this.options.body = body;
		this.options.headers[CONTENT_LENGTH] = Buffer.byteLength(body);

		return this;
	}

	sendRaw(arg) {
		this.options.body = arg;
		this.options.headers[CONTENT_LENGTH] = Buffer.byteLength(arg);

		return this;
	}

	form(fields = {}) {
		const boundary = `----tinyhttptest${Date.now().toString(16)}`;
		const parts = [];

		for (const [name, value] of Object.entries(fields)) {
			parts.push(`--${boundary}\r\n`);
			parts.push(`Content-Disposition: form-data; name="${name}"\r\n\r\n`);
			parts.push(`${value}\r\n`);
		}

		parts.push(`--${boundary}--\r\n`);
		const body = parts.join("");

		this.options.body = body;
		this.options.headers[CONTENT_TYPE] = `multipart/form-data; boundary=${boundary}`;
		this.options.headers[CONTENT_LENGTH] = Buffer.byteLength(body);

		return this;
	}

	test(arg, value, err) {
		let valid;

		if (arg instanceof Function) {
			try {
				valid = arg(value) === true;
			} catch {
				valid = false;
			}
		} else if (arg instanceof RegExp) {
			valid = arg !== void 0 && arg.test(value);
		} else if (typeof arg === OBJECT && typeof value === OBJECT) {
			valid = deepEqual(arg, value);
		} else if (!isNaN(arg) && !isNaN(value)) {
			valid = Number(arg) === Number(value);
		} else {
			valid = arg === value;
		}

		if (!valid) {
			throw new Error(err);
		}

		return this;
	}

	warning(type, expected, received) {
		const ve = expected instanceof RegExp ? expected.toString() : JSON.stringify(expected),
			vr = JSON.stringify(received);

		return UNEXPECTED_TYPE_A_B.replace(TYPE, type).replace(A, ve).replace(B, vr);
	}
}

/**
 * Creates an HTTP test instance.
 * @param {Object} [options] - Test options.
 * @param {string} [options.url] - URL to request.
 * @param {string} [options.method] - HTTP method.
 * @param {*} [options.body] - Request body.
 * @param {Object} [options.headers] - Request headers.
 * @param {number} [options.timeout] - Request timeout in milliseconds.
 * @param {boolean} [options.followRedirects] - Follow redirects.
 * @param {Object} [options.tls] - TLS options (rejectUnauthorized, ca, cert, key, servername, passphrase).
 * @param {Object} [options.agent] - Custom HTTP agent.
 * @returns {HTTPTest} A new HTTP test instance.
 */
function httptest({
	url = LOCALHOST,
	method = GET,
	body = null,
	headers = {},
	timeout = TIMEOUT,
	followRedirects = false,
	tls = {},
	agent = null,
	retry = 0,
	retryDelay = 0,
} = {}) {
	const type = method.toUpperCase();

	if (http.METHODS.includes(type) === false) {
		throw new Error(INVALID_HTTP_METHOD);
	}

	return new HTTPTest(
		url,
		type,
		headers,
		body,
		timeout,
		followRedirects,
		tls,
		agent,
		retry,
		retryDelay,
	);
}

exports.HTTPTest = HTTPTest;
exports.httptest = httptest;
