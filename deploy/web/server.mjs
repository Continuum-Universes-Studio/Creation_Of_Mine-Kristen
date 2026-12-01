import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const root = resolve(process.env.WEB_ROOT ?? "/site/dist");
const dataAssets = resolve(process.env.ASSETS_ROOT ?? "/site/data/assets");
const types = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403).end();
    return;
  }

  let selected = file;
  let metadata = null;
  if (pathname.startsWith("/assets/")) {
    const stored = resolve(dataAssets, `.${pathname.slice("/assets".length)}`);
    if (!stored.startsWith(dataAssets + sep)) {
      response.writeHead(403).end();
      return;
    }
    const storedMetadata = await stat(stored).catch(() => null);
    if (storedMetadata?.isFile()) {
      selected = stored;
      metadata = storedMetadata;
    }
  }
  if (!metadata) metadata = await stat(selected).catch(() => null);
  if (!metadata?.isFile()) {
    if (!extname(pathname) && (pathname === "/admin" || pathname.startsWith("/admin/"))) selected = resolve(root, "admin.html");
    else if (!extname(pathname) && !pathname.startsWith("/api/") && !pathname.startsWith("/assets/")) selected = resolve(root, "index.html");
    else {
      response.writeHead(404).end();
      return;
    }
    metadata = await stat(selected).catch(() => null);
  }

  if (!metadata?.isFile()) {
    response.writeHead(404).end();
    return;
  }

  response.writeHead(200, {
    "Content-Type": types[extname(selected).toLowerCase()] ?? "application/octet-stream",
    "Content-Length": metadata.size,
  });
  if (request.method === "HEAD") response.end();
  else {
    const stream = createReadStream(selected);
    stream.on("error", () => response.destroy());
    stream.pipe(response);
  }
}).listen(Number(process.env.PORT ?? 5173), process.env.HOST ?? "0.0.0.0");
