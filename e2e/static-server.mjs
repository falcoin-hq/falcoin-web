/*
 * Serves the static export the way Workers Static Assets serves it to this
 * app: a directory answers with its index.html, a directory path without its
 * trailing slash is redirected, and a missing file gets 404.html. No header of
 * public/_headers is reproduced: the policy under test is in the pages.
 * Usage: node e2e/static-server.mjs <directory> <port>
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? 4173);

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

function isFile(file) {
  return existsSync(file) && statSync(file).isFile();
}

function send(response, status, file) {
  const type = CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream";
  response.writeHead(status, { "Content-Type": type });
  createReadStream(file).pipe(response);
}

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  const file = path.join(root, decodeURIComponent(pathname));
  if (!file.startsWith(root)) {
    response.writeHead(400).end();
    return;
  }
  if (isFile(file)) {
    send(response, 200, file);
  } else if (isFile(path.join(file, "index.html"))) {
    if (pathname.endsWith("/")) {
      send(response, 200, path.join(file, "index.html"));
    } else {
      response.writeHead(308, { Location: `${pathname}/` }).end();
    }
  } else {
    send(response, 404, path.join(root, "404.html"));
  }
});

server.listen(port, "localhost", () => {
  console.log(`Serving ${root} on http://localhost:${port}`);
});
