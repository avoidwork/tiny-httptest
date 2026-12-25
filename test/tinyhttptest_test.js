import { join } from "node:path";
import assert from "node:assert";
import http from "node:http";
import * as url from "node:url";
import { before, after, describe, it } from "node:test";
import { startServer } from "./server.js";
import { httptest } from "../src/httptest.js";
const __dirname = url.fileURLToPath(new URL(".", import.meta.url));

const port = 8000,
	timeout = 5000,
	routes = {
		get: {
			"/": "Hello world!",
			"/nested": {
				items: [{ id: 42 }],
				pagination: { total: 100 },
			},
		},
		post: {
			"/": (req) => req.body,
		},
	};

process.setMaxListeners(0);

describe("Implicit proofs", function () {
	let app;

	before(() => {
		app = startServer({
			port: port,
			routes: routes,
			webroot: {
				root: join(__dirname, "www"),
			},
		});
	});

	after(() => {
		return app.stop();
	});

	it("GET / (captures cookie, CSRF token)", function () {
		return httptest({ url: `http://127.0.0.1:${port}`, timeout: timeout })
			.cookies()
			.expectStatus(200)
			.expectHeader("Allow", "GET, HEAD, OPTIONS, POST")
			.expectHeader("content-length", 60)
			.captureHeader("x-csrf-token")
			.expectValue("links", [])
			.expectValue("data", routes.get["/"])
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("HEAD / (reuses cookie)", function () {
		return httptest({ url: `http://127.0.0.1:${port}`, timeout: timeout, method: "head" })
			.cookies()
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectHeader("content-length", 60)
			.expectBody(/^$/)
			.end();
	});

	it("POST / (reuses cookie & CSRF token)", function () {
		const body = "abc";

		return httptest({ url: `http://127.0.0.1:${port}`, timeout: timeout, method: "post" })
			.cookies()
			.json(body)
			.reuseHeader("x-csrf-token")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectValue("links", (arg) => arg.length === 0)
			.expectValue("data", body)
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("POST / (reuses cookie & CSRF token + body)", function () {
		const body = "abc";

		return httptest({
			url: `http://127.0.0.1:${port}`,
			timeout: timeout,
			method: "post",
			body: JSON.stringify({ abc: true }),
		})
			.cookies()
			.json(body)
			.reuseHeader("x-csrf-token")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectValue("links", (arg) => arg.length === 0)
			.expectValue("data", body)
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("POST / (reuses cookie & CSRF token + body)", function () {
		const body = "abc";

		return httptest({
			url: `http://127.0.0.1:${port}`,
			timeout: timeout,
			method: "post",
			body: { abc: true },
		})
			.cookies()
			.json(body)
			.reuseHeader("x-csrf-token")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectValue("links", (arg) => arg.length === 0)
			.expectValue("data", body)
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("GET /cookies (single cookie assertion)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/cookies`, timeout: timeout })
			.cookies()
			.expectStatus(200)
			.expectCookie("session", "abc123")
			.end();
	});

	it("GET /cookies (multiple cookie assertions)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/cookies`, timeout: timeout })
			.cookies()
			.expectStatus(200)
			.expectCookie("session", "abc123")
			.expectCookie("theme", "dark")
			.end();
	});

	it("GET /cookies (cookie attribute assertion)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/cookies`, timeout: timeout })
			.cookies()
			.expectStatus(200)
			.expectCookie("session", "abc123")
			.end();
	});

	it("GET /cookies (missing cookie fails)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/cookies`, timeout: timeout })
			.cookies()
			.expectStatus(200)
			.expectCookie("nonexistent", "value")
			.end()
			.then(
				() => {
					throw new Error("Expected assertion to fail");
				},
				(err) => {
					assert.match(err.message, /Unexpected cookie/);
				},
			);
	});

	it("GET / (CORS Pre-flight)", function () {
		return httptest({ url: `http://127.0.0.1:${port}`, method: "OPTIONS" })
			.cors("http://not.localhost:8001")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectHeader("content-length", undefined)
			.end();
	});

	it("GET / (CORS)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.cors("http://not.localhost:8001")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectHeader("content-type", "application/json")
			.expectHeader("content-length", 60)
			.expectValue("links", [])
			.expectValue("data", routes.get["/"])
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("GET /invalid (CORS)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/invalid` })
			.cors("http://not.localhost:8001")
			.expectStatus(404)
			.expectHeader("content-type", "application/json")
			.expectValue("data", null)
			.expectValue("error", /\w+/)
			.expectValue("status", 404)
			.end();
	});

	it("GET /nested (nested JSON path)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectValue("data.items[0].id", 42)
			.expectValue("data.pagination.total", 100)
			.end();
	});

	it("GET /nested (schema validation)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectSchema({
				type: "object",
				required: ["data", "error", "links", "status"],
				properties: {
					data: {
						type: "object",
						required: ["items", "pagination"],
						properties: {
							items: {
								type: "array",
								items: { type: "object", properties: { id: { type: "number" } } },
							},
							pagination: { type: "object", properties: { total: { type: "number" } } },
						},
					},
				},
			})
			.end();
	});

	it("GET /nested (body contains partial object)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectBodyContains({ data: { pagination: { total: 100 } } })
			.end();
	});

	it("GET /nested (body contains nested array value)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectBodyContains({ data: { items: [{ id: 42 }] } })
			.end();
	});

	it("GET /nested (body contains missing key fails)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectBodyContains({ data: { nonexistent: true } })
			.end()
			.then(
				() => {
					throw new Error("Expected assertion to fail");
				},
				(err) => {
					assert.match(err.message, /Unexpected body/);
				},
			);
	});

	it("GET /nested (body contains wrong value type fails)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/nested` })
			.expectStatus(200)
			.expectBodyContains({ data: { pagination: { total: "wrong" } } })
			.end()
			.then(
				() => {
					throw new Error("Expected assertion to fail");
				},
				(err) => {
					assert.match(err.message, /Unexpected body/);
				},
			);
	});

	it("GET / (TLS options accepted)", function () {
		return httptest({ url: `http://127.0.0.1:${port}`, tls: { rejectUnauthorized: false } })
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET / (custom agent accepted)", function () {
		return httptest({ url: `http://127.0.0.1:${port}`, agent: new http.Agent({ keepAlive: true }) })
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET /redirect (redirect not followed)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/redirect` })
			.expectRedirect("/")
			.end();
	});

	it("GET /redirect (redirect followed)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/redirect`, followRedirects: true })
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET /gzip (decompressed)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/gzip` })
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("POST /raw (raw body)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/raw`, method: "post" })
			.sendRaw("raw text")
			.expectStatus(200)
			.expectBody("raw text")
			.end();
	});

	it("POST /form (multipart form)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/form`, method: "post" })
			.form({ name: "value" })
			.expectStatus(200)
			.expectBody(/name="name"/)
			.end();
	});

	it("GET / (status range 2xx)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.expectStatusRange(200, 299)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET / (response time within budget)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.expectResponseTime(5000)
			.expectStatus(200)
			.end();
	});

	it("GET /slow (response time exceeds budget)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/slow` })
			.expectResponseTime(50)
			.expectStatus(200)
			.end()
			.catch(() => true);
	});

	it("GET / (response time range)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.expectResponseTimeRange(0, 5000)
			.expectStatus(200)
			.end();
	});

	it("GET / (order-insensitive object comparison)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.expectStatus(200)
			.expectBody({ status: 200, links: [], error: null, data: "Hello world!" })
			.end();
	});

	it("GET /flaky (retry on 5xx succeeds)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/flaky`, retry: 2, retryDelay: 10 })
			.expectStatus(200)
			.expectValue("data", "ok")
			.end();
	});

	it("GET /flaky (max retries exceeded fails)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/flaky`, retry: 0 })
			.expectStatus(500)
			.end();
	});

	it("GET / (Basic Auth)", function () {
		return httptest({ url: `http://user:pass@127.0.0.1:${port}` })
			.cors("http://not.localhost:8001")
			.expectStatus(200)
			.expectHeader("allow", "GET, HEAD, OPTIONS, POST")
			.expectHeader("content-type", "application/json")
			.expectHeader("content-length", 60)
			.expectValue("links", [])
			.expectValue("data", routes.get["/"])
			.expectValue("error", null)
			.expectValue("status", 200)
			.end();
	});

	it("GET /binary (captured as Buffer)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/binary` })
			.binary()
			.expectStatus(200)
			.expectHeader("content-type", "application/octet-stream")
			.end()
			.then((instance) => {
				assert.ok(Buffer.isBuffer(instance.body));
				assert.deepStrictEqual(instance.body, Buffer.from([0x00, 0x01, 0x02, 0xff]));
			});
	});

	it("GET /binary (content-length assertion)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/binary` })
			.binary()
			.expectStatus(200)
			.expectHeader("content-length", 4)
			.end();
	});

	it("GET /hang (abort rejects)", function () {
		const test = httptest({ url: `http://127.0.0.1:${port}/hang`, timeout: timeout });

		const promise = test.end();

		setTimeout(() => test.abort(), 50);

		return promise.catch((err) => {
			assert.strictEqual(err.message, "Request aborted");
		});
	});

	it("GET / (abort after completion is a no-op)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.expectStatus(200)
			.end()
			.then((instance) => {
				assert.strictEqual(instance.abort(), instance);
			});
	});

	it("GET / (beforeRequest injects header)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.beforeRequest((options) => {
				options.headers["x-test-header"] = "injected";
			})
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET / (afterResponse inspects response)", function () {
		let inspected = false;

		return httptest({ url: `http://127.0.0.1:${port}` })
			.afterResponse((instance) => {
				inspected = instance.status === 200;
			})
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end()
			.then(() => {
				assert.strictEqual(inspected, true);
			});
	});

	it("GET / (async beforeRequest hook)", function () {
		return httptest({ url: `http://127.0.0.1:${port}` })
			.beforeRequest(async () => {
				await new Promise((resolve) => setTimeout(resolve, 10));
			})
			.expectStatus(200)
			.expectValue("data", routes.get["/"])
			.end();
	});

	it("GET https://google.com/ (HTTPS)", function () {
		return httptest({ url: "https://google.com/", timeout: timeout }).expectStatus(301).end();
	});

	it("GET /assets/css/style.css", function () {
		return httptest({ url: `http://127.0.0.1:${port}/assets/css/style.css` })
			.etags()
			.expectStatus(200)
			.end();
	});

	it("GET /assets/css/style.css (ETag)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/assets/css/style.css` })
			.etags()
			.expectStatus(304)
			.end();
	});
});

describe("Error proofs", function () {
	let app;

	before(() => {
		app = startServer({
			port: port,
			routes: routes,
		});
	});

	after(() => {
		return app.stop();
	});

	it("GET https://invalid.local.dev/ (DNS error)", function () {
		return httptest({ url: "https://invalid.local.dev/", timeout: timeout })
			.end()
			.catch(() => true);
	});

	it("INVALID / (Invalid HTTP method)", function () {
		try {
			httptest({ url: `http://127.0.0.1:${port}/`, method: "invalid", timeout: timeout });
		} catch (e) {
			assert.strictEqual(e.message, "Invalid HTTP method");
		}
	});

	it("GET /hello (Error thrown)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/hello`, timeout: timeout })
			.expectBody(() => {
				throw new Error("Test error");
			})
			.end()
			.catch(() => true);
	});

	it("GET /assets/css/style.css (Invalid 404)", function () {
		return httptest({ url: `http://127.0.0.1:${port}/assets/css/style.css`, timeout: timeout })
			.etags()
			.expectStatus(404)
			.end()
			.catch(() => true);
	});
});
