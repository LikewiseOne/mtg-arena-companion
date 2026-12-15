import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const folder = "dist";
const paths = (await readdir(folder, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== "sw.js")
  .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll("\\", "/"))
  .sort();
const digest = createHash("sha256");
for (const path of paths) {
  digest.update(path);
  digest.update(await readFile(join(folder, path)));
}
const worker = [
  'const prefix = "arena-companion:" + self.registration.scope + ":";',
  'const cacheName = prefix + ' + JSON.stringify(digest.digest("hex").slice(0, 16)) + ";",
  'const paths = ' + JSON.stringify(["./", ...paths]) + ".map(path => new URL(path, self.registration.scope).href);",
  'self.addEventListener("install", event => {',
  '  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths)));',
  '});',
  'self.addEventListener("activate", event => {',
  '  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name =>',
  '    name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)))).then(() => self.clients.claim()));',
  '});',
  'self.addEventListener("fetch", event => {',
  '  const {request} = event;',
  '  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;',
  '  if (request.mode === "navigate") {',
  '    const url = new URL(request.url);',
  '    const scope = new URL(self.registration.scope);',
  '    if (url.pathname === scope.pathname || url.pathname === scope.pathname + "index.html") {',
  '      event.respondWith(caches.open(cacheName).then(cache => cache.match(paths[0])).then(cached => cached || fetch(request)));',
  '    }',
  '  } else if (paths.includes(request.url)) {',
  '    event.respondWith(caches.open(cacheName).then(cache => cache.match(request)).then(cached => cached || fetch(request)));',
  '  }',
  '});',
  '',
].join("\n");
await writeFile(join(folder, "sw.js"), worker);
