import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pkg = require("../package.json");
const { homepage, version } = pkg;

/** HTTP response status key. */
export const STATUS = "status";
/** HTTP response body key. */
export const BODY = "body";
/** HTTP response headers key. */
export const HEADERS = "headers";
/** HTTP response header key. */
export const HEADER = "header";
/** Expected values key. */
export const VALUES = "values";
/** Expected cookies key. */
export const COOKIES = "cookies";
/** Cookie type. */
export const COOKIE = "cookie";
/** Empty string. */
export const EMPTY = "";
/** User-Agent header name. */
export const USER_AGENT = "user-agent";
/** User-Agent header value. */
export const USER_AGENT_VALUE = `tiny-httptest bot/${version} (${homepage})`;
/** Application JSON content type. */
export const APPLICATION_JSON = "application/json";
/** Boolean true string. */
export const TRUE = "true";
/** Access-Control-Allow-Origin header name. */
export const ACCESS_CONTROL_ALLOW_ORIGIN = "access-control-allow-origin";
/** Access-Control-Request-Headers header name. */
export const ACCESS_CONTROL_REQUEST_HEADERS = "access-control-request-headers";
/** Access-Control-Allow-Headers header name. */
export const ACCESS_CONTROL_ALLOW_HEADERS = "access-control-allow-headers";
/** Access-Control-Allow-Credentials header name. */
export const ACCESS_CONTROL_ALLOW_CREDENTIALS = "access-control-allow-credentials";
/** Access-Control-Expose-Headers header name. */
export const ACCESS_CONTROL_EXPOSE_HEADERS = "access-control-expose-headers";
/** Content-Type header name. */
export const CONTENT_TYPE = "content-type";
/** OPTIONS HTTP method. */
export const OPTIONS = "OPTIONS";
/** If-None-Match header name. */
export const IF_NONE_MATCH = "if-none-match";
/** Set-Cookie header name. */
export const SET_COOKIE = "set-cookie";
/** URL delimiter. */
export const DELIMITER = ":";
/** HTTP protocol. */
export const HTTP = "http";
/** UTF-8 encoding. */
export const UTF8 = "utf8";
/** Data event name. */
export const DATA = "data";
/** End event name. */
export const END = "end";
/** Error event name. */
export const ERROR = "error";
/** String type. */
export const STRING = "string";
/** Content-Length header name. */
export const CONTENT_LENGTH = "content-length";
/** Object type. */
export const OBJECT = "object";
/** GET HTTP method. */
export const GET = "GET";
/** Default request timeout in milliseconds. */
export const TIMEOUT = 30000;
/** Default localhost URL. */
export const LOCALHOST = "http://localhost";
/** Invalid HTTP method error message. */
export const INVALID_HTTP_METHOD = "Invalid HTTP method";
/** Unexpected value error message template. */
export const UNEXPECTED_TYPE_A_B = "Unexpected %TYPE: expected %A, received %B";
/** Type placeholder. */
export const TYPE = "%TYPE";
/** A placeholder. */
export const A = "%A";
/** B placeholder. */
export const B = "%B";
/** Basic auth header template. */
export const BASIC = "Basic %A";
