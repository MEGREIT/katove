// Serves the static mirror in ./public:
//  - real files from public/
//  - /_next/image?... requests via public/_next/image-cache-map.json
//  - everything else falls back to index.html
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

let cacheMap;
async function getCacheMap() {
  if (!cacheMap) cacheMap = JSON.parse(await readFile(path.join(publicDir, "_next", "image-cache-map.json"), "utf8"));
  return cacheMap;
}

async function sendFile(res, rel, status = 200) {
  const full = path.join(publicDir, rel);
  if (!full.startsWith(publicDir + path.sep)) return false;
  try {
    const data = await readFile(full);
    res.statusCode = status;
    res.setHeader("Content-Type", types[path.extname(full).toLowerCase()] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    res.end(data);
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }

  if (pathname === "/_next/image") {
    const map = await getCacheMap();
    const target = map[url.pathname + url.search] || map[req.url];
    if (target && (await sendFile(res, target.replace(/^\/+/, "")))) return;
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Image not available");
  }

  const rel = path.normalize(pathname).replace(/^([/\\])+/, "");
  if (rel && !rel.endsWith("/") && (await sendFile(res, rel))) return;
  await sendFile(res, "index.html");
}
