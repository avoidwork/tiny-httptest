/** Cookie jar store keyed by host:port. */
export const jar = new Map();
/** Captured header store keyed by header name. */
export const captured = new Map();
/** ETag store keyed by host:port:path. */
export const etags = new Map();
