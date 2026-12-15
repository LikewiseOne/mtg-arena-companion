import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile, writeFile, stat, mkdir, rename } from "node:fs/promises";
import { resolve, join } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import { parseArenaLog, parseArenaCaptureFile } from "../src/arena-log.ts";

const { values } = parseArgs({ options: { "log-dir": { type: "string" }, "data-dir": { type: "string" }, once: { type: "boolean" } } });
const logDir = resolve(values["log-dir"] || join(homedir(), "AppData", "LocalLow", "Wizards Of The Coast", "MTGA"));
const dataDir = resolve(values["data-dir"] || join(process.env.LOCALAPPDATA || homedir(), "MTG Arena Companion"));
const captureFile = join(dataDir, "arena-captures.json");
const tokenFile = join(dataDir, "pairing-code.txt");
const allowedOrigin = "https://likewiseone.github.io";
const port = 8789;
const versions = new Map();
const matches = new Map();

await mkdir(dataDir, { recursive: true });
try {
  for (const match of parseArenaCaptureFile(await readFile(captureFile, "utf8"))) matches.set(match.id, match);
} catch (error) {
  if (error.code !== "ENOENT") throw new Error("The saved capture file is invalid: " + captureFile, { cause: error });
}

function captureBody() {
  return JSON.stringify({
    format: "mtga-arena-captures:v1",
    matches: [...matches.values()].sort((left, right) => left.playedAt.localeCompare(right.playedAt)),
  }, null, 2) + "\n";
}

let pendingWrite = false;
let lastScan;
async function scan() {
  const files = ["Player-prev.log", "Player.log"];
  for (const name of files) {
    try {
      const path = join(logDir, name);
      const meta = await stat(path);
      const signature = [meta.dev, meta.ino, meta.size, meta.mtimeMs].join(":");
      if (signature === versions.get(name)) continue;
      // Re-read a changed log so partial writes and session rotations can be recovered.
      for (const match of parseArenaLog(await readFile(path, "utf8"))) {
        if (!matches.has(match.id)) {
          matches.set(match.id, match);
          pendingWrite = true;
        }
      }
      versions.set(name, signature);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      versions.delete(name);
    }
  }
  if (pendingWrite || !lastScan) {
    const temporary = captureFile + ".tmp";
    await writeFile(temporary, captureBody(), "utf8");
    await rename(temporary, captureFile);
    if (pendingWrite) console.log("Captured matches: " + matches.size);
    pendingWrite = false;
  }
  lastScan = new Date().toISOString();
}

await scan();
if (values.once) {
  console.log("Saved " + matches.size + " completed matches to " + captureFile);
} else {
  let code;
  try {
    code = (await readFile(tokenFile, "utf8")).trim();
    if (!/^[a-f0-9]{32}$/.test(code)) throw new Error("The saved pairing code is invalid.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    code = randomBytes(16).toString("hex");
    await writeFile(tokenFile, code + "\n", { mode: 0o600, flag: "wx" });
  }
  const expected = Buffer.from("Bearer " + code);
  const server = createServer((request, response) => {
    if (request.headers.host !== "127.0.0.1:" + port || request.headers.origin !== allowedOrigin ||
        request.url !== "/v1/matches") {
      response.writeHead(403).end();
      return;
    }
    response.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    response.setHeader("Vary", "Origin");
    response.setHeader("Cache-Control", "no-store");
    if (request.method === "OPTIONS") {
      response.setHeader("Access-Control-Allow-Methods", "GET");
      response.setHeader("Access-Control-Allow-Headers", "Authorization");
      response.writeHead(204).end();
      return;
    }
    const supplied = Buffer.from(request.headers.authorization ?? "");
    if (request.method !== "GET" || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      response.writeHead(403).end();
      return;
    }
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.writeHead(200).end(captureBody());
  });
  server.listen(port, "127.0.0.1", () => {
    console.log("MTG Arena Companion is watching " + logDir);
    console.log("Pairing code: " + code);
    console.log("Capture JSON: " + captureFile);
    console.log("Leave this window open while you play. Press Ctrl+C to stop.");
  });
  let scanning = false;
  setInterval(async () => {
    if (scanning) return;
    scanning = true;
    try {
      await scan();
    } catch (error) {
      console.error("Could not refresh Arena logs: " + error.message);
    } finally {
      scanning = false;
    }
  }, 4000);
}
