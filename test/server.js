import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import zlib from "node:zlib";
import { woodland } from "woodland";

export const structured = (data, status = 200, error = null) => ({
	data,
	error,
	links: [],
	status,
});

const ALLOW = "GET, HEAD, OPTIONS, POST";
const MIME = {
	".css": "text/css",
	".html": "text/html",
	".js": "application/javascript",
	".json": "application/json",
	".svg": "image/svg+xml",
	".png": "image/png",
	".map": "application/json",
};

export function startServer({ port, routes, webroot } = {}) {
	const app = woodland({
		origins: ["http://not.localhost:8001"],
		corsExpose: "content-type",
		logging: { enabled: false },
		etags: false,
	});

	app.always((req, res, next) => {
		if (req.method === "POST") {
			let body = "";
			req.on("data", (chunk) => (body += chunk));
			req.on("end", () => {
				try {
					req.body = JSON.parse(body);
				} catch {
					req.body = body;
				}
				next();
			});
		} else {
			next();
		}
	});

	app.always((req, res, next) => {
		res.header("x-csrf-token", "csrf-token");
		res.header("set-cookie", "session=abc123; Path=/");
		next();
	});

	for (const [method, map] of Object.entries(routes)) {
		for (const [path, handler] of Object.entries(map)) {
			app[method](path, (req, res) => {
				const data = typeof handler === "function" ? handler(req, res) : handler;
				res.json(structured(data));
			});
		}
	}

	app.get("/redirect", (req, res) => {
		res.status(302).header("location", "/").send("");
	});

	app.get("/gzip", (req, res) => {
		const body = zlib.gzipSync(JSON.stringify(structured("Hello world!")));
		res.header("content-encoding", "gzip");
		res.header("content-type", "application/json");
		res.end(body);
	});

	app.post("/raw", (req, res) => {
		res.send(req.body);
	});

	app.post("/form", (req, res) => {
		res.send(req.body);
	});

	let flakyCount = 0;

	app.get("/flaky", (req, res) => {
		flakyCount++;

		if (flakyCount % 2 === 1) {
			res.json(structured(null, 500, "Server Error"), 500);
		} else {
			res.json(structured("ok"));
		}
	});

	app.get("/slow", (req, res) => {
		setTimeout(() => {
			res.json(structured("slow"));
		}, 100);
	});

	app.get("/binary", (req, res) => {
		const body = Buffer.from([0x00, 0x01, 0x02, 0xff]);
		res.header("content-type", "application/octet-stream");
		res.end(body);
	});

	app.get("/cookies", (req, res) => {
		res.header("set-cookie", ["session=abc123; Path=/", "theme=dark; Path=/; HttpOnly"]);
		res.json(structured("cookies"));
	});

	app.get("/hang", () => {
		// Never respond — used to test request cancellation
	});

	app.get("/(.*)", (req, res) => {
		const rel = req.parsed.pathname.slice(1);
		const file = webroot?.root ? resolve(webroot.root, rel) : null;

		if (file && existsSync(file) && !req.parsed.pathname.endsWith("/")) {
			const content = readFileSync(file);
			const etag = `"${createHash("sha1").update(content).digest("base64")}"`;

			if (req.headers["if-none-match"] === etag) {
				res.status(304).send("");
			} else {
				res.header("etag", etag);
				res.header("content-type", MIME[extname(file)] || "application/octet-stream");
				res.send(content);
			}
		} else {
			res.json(structured(null, 404, "Not Found"), 404);
		}
	});

	const route = app.route;
	app.route = (req, res) => {
		if (req.method === "OPTIONS") {
			res.statusCode = 200;
			res.setHeader("allow", ALLOW);
			res.setHeader("access-control-allow-origin", req.headers.origin);
			res.setHeader("access-control-allow-credentials", "true");
			res.setHeader("access-control-allow-methods", ALLOW);
			res.setHeader("access-control-allow-headers", "content-type");
			res.end("");
		} else {
			route(req, res);
		}
	};

	const server = createServer(app.route);
	server.listen(port);

	return {
		stop: () =>
			new Promise((resolve) => {
				server.close(() => resolve());
			}),
	};
}
