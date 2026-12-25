/** Matches the GET, HEAD, OPTIONS allow header. */
export const headersGet = /GET, HEAD, OPTIONS/;
/** Matches the content-type header in a comma-separated list. */
export const headersContentType = /(, )?content-type(, )?/;
/** Matches JSON or JavaScript content types. */
export const maybeJsonHeader =
	/^(application\/(json|(x-)?javascript)|text\/(javascript|x-javascript|x-json))/;
/** Matches any non-empty value. */
export const notEmpty = /\w+/;
/** Matches a quoted string. */
export const quoted = /^".*"$/;
