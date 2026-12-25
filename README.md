# Tiny HTTP Test

[![npm version](https://img.shields.io/npm/v/tiny-httptest.svg)](https://www.npmjs.com/package/tiny-httptest)
[![license](https://img.shields.io/badge/license-BSD--3--Clause-blue.svg)](LICENSE)

tiny-httptest is a lightweight HTTP test framework that makes it easy to validate CORS is working, capture cookies & HTTP response headers (including etags), and reuse them for sequential tests.

## Installation

```bash
npm install --save-dev tiny-httptest
```

## Requirements

- Node.js `>= 24`

## Using the factory

```javascript
import { httptest } from "tiny-httptest";

describe("HTTP Tests", () => {
  it("GET /somefile (Captured the etag)", function () {
    return httptest({ url: `http://localhost:${port}/somefile` })
      .etags()
      .expectStatus(200)
      .end();
  });

  it("GET /somefile (Reused the ETag)", function () {
    return httptest({ url: `http://localhost:${port}/somefile` })
      .etags()
      .expectStatus(304)
      .end();
  });

  it("GET /invalid-file", function () {
    return httptest({ url: `http://localhost:${port}/invalid-file` })
      .expectStatus(404)
      .end();
  });
});
```

## Using the Class

```javascript
import { HTTPTest } from "tiny-httptest";

class MyTestRunner extends HTTPTest {}
```

## Options

The `httptest()` factory accepts the following options:

| Option            | Type      | Default            | Description                                                              |
| ----------------- | --------- | ------------------ | ------------------------------------------------------------------------ |
| `url`             | `string`  | `http://localhost` | URL & port to request.                                                   |
| `method`          | `string`  | `GET`              | HTTP request method.                                                     |
| `body`            | `*`       | `null`             | HTTP request body, can be `String`, `Object`, or `Array`.                |
| `headers`         | `Object`  | `{}`               | HTTP request headers.                                                    |
| `timeout`         | `number`  | `30000`            | Request timeout in milliseconds.                                         |
| `followRedirects` | `boolean` | `false`            | Follow HTTP redirects (up to 10).                                        |
| `tls`             | `Object`  | `{}`               | TLS options (`rejectUnauthorized`, `ca`, `cert`, `key`, `servername`).   |
| `agent`           | `Object`  | `null`             | Custom HTTP agent (e.g. for keep-alive or proxy support).                |
| `retry`           | `number`  | `0`                | Number of retries on transient failures (5xx or network errors).         |
| `retryDelay`      | `number`  | `0`                | Delay in milliseconds between retries.                                   |

## API

### Request configuration

#### `send(arg)`

Decorates `arg` as the request body & sets request headers. Objects and arrays are JSON-stringified.

#### `sendRaw(arg)`

Sets the request body verbatim, without JSON serialization.

#### `json([arg])`

Sets request & response to `JSON`, sends `arg` if not `undefined`.

#### `form(fields = {})`

Sends a `multipart/form-data` request with the given fields.

#### `cookies([state = true])`

Enables or disables cookie capture & reuse.

#### `etags([state = true])`

Enables or disables ETag capture & reuse.

#### `captureHeader(name)`

Captures a header to be reused by another instance of `HTTPTest`.

#### `reuseHeader(name)`

Reuses a captured header from another instance of `HTTPTest`.

#### `cors([hostname, success = true])`

Sets request & response header expectations, defaults to request `hostname` if the optional argument is not supplied. When testing an error case, pass `false` as the second parameter to not expect CORS headers.

#### `binary([state = true])`

Captures the response body as a `Buffer` instead of a UTF-8 string.

#### `beforeRequest(fn)`

Registers a hook that runs before the request is sent. The hook receives the request `options` and may return a `Promise`.

#### `afterResponse(fn)`

Registers a hook that runs after the response is processed. The hook receives the `HTTPTest` instance.

### Assertions

#### `expectStatus([value = 200])`

Sets an expectation of the response status code, default value is `200`.

#### `expectStatusRange(min, max)`

Sets an expectation that the response status code falls within `[min, max]`.

#### `expectRedirect([location])`

Sets an expectation of a 3xx redirect status, optionally asserting the `location` header.

#### `expectBody([value = /\w+/])`

Sets an expectation of the response body. The default value is a `RegExp` that tests whether there is a response body.

#### `expectBodyContains(partial)`

Asserts the response body contains the given partial object (deep subset match), including nested objects and array values.

#### `expectHeader(name, [value = /\w+/])`

Sets an expectation of a response header. The default value is a `RegExp` that tests whether there is a header value.

#### `expectCookie(name, [value = /\w+/])`

Sets an expectation of a parsed `set-cookie` cookie by name.

#### `expectJson()`

Sets an expectation of the response header `content-type`, supporting correct and common incorrect header values.

#### `expectValue(name, value)`

Sets an expectation of a value at a nested JSON path in the response body (e.g. `data.items[0].id`).

#### `expectSchema(schema)`

Validates the response body against a JSON schema.

#### `expectResponseTime(maxMs)`

Sets an expectation that the response time is at most `maxMs` milliseconds.

#### `expectResponseTimeRange(min, max)`

Sets an expectation that the response time falls within `[min, max]` milliseconds.

### Lifecycle

#### `end()`

Ends the request. The `Promise` resolves with the `HTTPTest` instance or rejects with an `Error`.

#### `abort()`

Cancels an in-flight request. The promise rejects with `"Request aborted"`.

#### `process()`

Processes the response of the `HTTPTest` instance.

#### `test(arg, value, err)`

Validates that `arg` is equal to or passes the `value` test, throwing an `Error` with `err` as the message if invalid.

## Testing

Run `npm run test-setup` after installing modules, then `npm test` (which runs lint, build, and the test suite with coverage).

```console
  Implicit proofs
    ✔ GET / (captures cookie, CSRF token)
    ✔ GET /cookies (single cookie assertion)
    ✔ GET /nested (body contains partial object)
    ✔ GET /redirect (redirect followed)
    ✔ GET /gzip (decompressed)
    ✔ GET /binary (captured as Buffer)
    ✔ GET /flaky (retry on 5xx succeeds)
    ✔ GET / (beforeRequest injects header)
    ✔ GET / (afterResponse inspects response)
    ✔ GET /assets/css/style.css (ETag)
    ✔ GET /hang (abort rejects)
    ...

  Error proofs
    ✔ INVALID / (Invalid HTTP method)
    ✔ GET /hello (Error thrown)
    ✔ GET /assets/css/style.css (Invalid 404)
    ...

  48 tests, 47 passing
```

## License

Copyright (c) 2026 Jason Mulligan
Licensed under the BSD-3-Clause license.
