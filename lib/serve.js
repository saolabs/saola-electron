'use strict';
const path = require('node:path');

/** Map a request path of the app scheme to a file inside `dist`; null when it would leave `dist`. `/` is the entry page. */
function resolveRequestPath(dist, pathname, entry = 'index.html') {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { return null; }
    const file = path.join(dist, path.normalize(decoded === '/' ? `/${entry}` : decoded));
    return file.startsWith(dist + path.sep) ? file : null;
}

module.exports = { resolveRequestPath };
