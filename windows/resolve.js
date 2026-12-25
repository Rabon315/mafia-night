'use strict';
const path = require('path');

// Maps a request URL (mafia://app/some/file.js) to a file inside rootDir.
// Returns null when the path would escape rootDir (path traversal) or is malformed.
function resolveRequest(rootDir, requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  const root = path.resolve(rootDir);
  const file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return file;
}

module.exports = { resolveRequest };
