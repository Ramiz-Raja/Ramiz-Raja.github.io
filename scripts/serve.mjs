// Serves the static build in out/ on http://127.0.0.1:4173
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const root = resolve("out");
const types = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".pdf": "application/pdf",
};

createServer(async (req, res) => {
  let file = resolve(root, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (file === root) file = join(root, "index.html");
  try {
    if (!file.startsWith(root + sep)) throw new Error("outside root");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" }).end(await readFile(join(root, "404.html")).catch(() => "Not found"));
  }
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
