// Serves the static mirror in ./public.
//  - real files from public/
//  - /_next/image?... via public/_next/image-cache-map.json
//  - any other path falls back to index.html
// Small content edits are applied on the fly (see PATCHES) so the mirrored files stay untouched.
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

const emailStyle = "display:block;margin-top:0.35rem;font-family:var(--font-inter), sans-serif;font-size:1rem;color:var(--bone-dim);text-decoration:none;transition:color 0.25s ease";
const emailLink = (e) => `<a href="mailto:${e}" style="${emailStyle}">${e}</a>`;

const PATCHES = {
  "index.html": [
    [
      '<link rel="icon" href="/favicon.ico?favicon.0x3dzn~oxb6tn.ico" sizes="256x256" type="image/x-icon"/>',
      '<link rel="shortcut icon" href="/echelon-favicon-v3.ico" type="image/x-icon"/><link rel="icon" href="/echelon-favicon-v3.ico" sizes="any" type="image/x-icon"/><link rel="icon" href="/echelon-emblem-favicon.png?v=3" sizes="256x256" type="image/png"/>',
    ],
    ['+7 919 768-79-77</a>', '+7 919 768-79-77</a>' + emailLink("er@echeloninternational.ge")],
    ['+995 592 66 17 17</a>', '+995 592 66 17 17</a>' + emailLink("sm@echeloninternational.ge")],
  ],
  "_next/static/chunks/0nua9._xqgqri.js": [
    ['phone:"+7 919 768-79-77"}', 'phone:"+7 919 768-79-77",email:"er@echeloninternational.ge"}'],
    ['phone:"+995 592 66 17 17"}]', 'phone:"+995 592 66 17 17",email:"sm@echeloninternational.ge"}]'],
    [
      'onMouseLeave:e=>e.target.style.color="var(--bone-dim)",children:e.phone})]},e.name))',
      'onMouseLeave:e=>e.target.style.color="var(--bone-dim)",children:e.phone}),(0,s.jsx)("a",{href:`mailto:${e.email}`,style:{display:"block",marginTop:"0.35rem",fontFamily:"var(--font-inter), sans-serif",fontSize:"1rem",color:"var(--bone-dim)",textDecoration:"none",transition:"color 0.25s ease"},onMouseEnter:e=>e.target.style.color="var(--bone)",onMouseLeave:e=>e.target.style.color="var(--bone-dim)",children:e.email})]},e.name))',
    ],
  ],
};

const patched = new Map();
async function load(rel) {
  const full = path.join(publicDir, rel);
  if (!full.startsWith(publicDir + path.sep)) return null;
  const key = rel.split(path.sep).join("/");
  if (PATCHES[key]) {
    if (!patched.has(key)) {
      let text = await readFile(full, "utf8");
      for (const [from, to] of PATCHES[key]) text = text.split(from).join(to);
      patched.set(key, Buffer.from(text));
    }
    return { full, data: patched.get(key) };
  }
  return { full, data: await readFile(full) };
}

async function sendFile(res, rel) {
  try {
    const f = await load(rel);
    if (!f) return false;
    res.statusCode = 200;
    res.setHeader("Content-Type", types[path.extname(f.full).toLowerCase()] || "application/octet-stream");
    res.setHeader("Cache-Control", "no-store");
    res.end(f.data);
    return true;
  } catch {
    return false;
  }
}

let cacheMap;
async function getCacheMap() {
  if (!cacheMap) cacheMap = JSON.parse(await readFile(path.join(publicDir, "_next", "image-cache-map.json"), "utf8"));
  return cacheMap;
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
