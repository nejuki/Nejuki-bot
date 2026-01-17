/* ============================================================
   NEJUKI BOT — OPS DEPLOY SYSTEM :: ENTERPRISE EDITION
   Author : Nejuki Ops Runtime
   Mode   : GLOBAL / GUILD / DRY-RUN / DIFF / EXPORT
============================================================ */

import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import { fileURLToPath, pathToFileURL } from "url";
import { REST, Routes } from "discord.js";
import fetch from "node-fetch";
import readline from "readline";
import "dotenv/config";

/* ============================================================
   COLOR ENGINE
============================================================ */
const C = {
  r: "\x1b[0m",
  b: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

/* ============================================================
   TIME
============================================================ */
function now() {
  return new Date().toLocaleTimeString("vi-VN");
}
function date() {
  return new Date().toLocaleDateString("vi-VN");
}

/* ============================================================
   FILE LOGGER
============================================================ */
const LOG_DIR = path.join(process.cwd(), "logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const LOG_FILE = path.join(LOG_DIR, `deploy-${Date.now()}.log`);

function stripColor(t) {
  return t.replace(/\x1b\[[0-9;]*m/g, "");
}
function fileLog(t) {
  fs.appendFileSync(LOG_FILE, stripColor(t) + "\n");
}

/* ============================================================
   CONSOLE LOGGER
============================================================ */
function log(tag, msg, color = C.gray) {
  const line = `${C.gray}${now()}${C.r} ${C.b}${color}[${tag}]${C.r} ${msg}`;
  console.log(line);
  fileLog(line);
}

/* ============================================================
   ASCII LOGO
============================================================ */
function banner() {
  const g = [C.magenta, C.blue, C.cyan, C.green, C.yellow, C.red];
  const logo = [
    "███╗   ██╗███████╗     ██╗██╗   ██╗██╗  ██╗██╗",
    "████╗  ██║██╔════╝     ██║██║   ██║██║ ██╔╝██║",
    "██╔██╗ ██║█████╗       ██║██║   ██║█████╔╝ ██║",
    "██║╚██╗██║██╔══╝  ██   ██║██║   ██║██╔═██╗ ██║",
    "██║ ╚████║███████╗╚█████╔╝╚██████╔╝██║  ██╗██║",
    "╚═╝  ╚═══╝╚══════╝ ╚════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝",
    "        N E J U K I   O P S   D E P L O Y",
  ];
  console.clear();
  console.log("\n");
  logo.forEach((l, i) => console.log(`${C.b}${g[i % g.length]}${l}${C.r}`));
  console.log("\n");
}

/* ============================================================
   PROGRESS BAR
============================================================ */
function progress(p, label = "") {
  const w = 32;
  const f = Math.round((p / 100) * w);
  readline.cursorTo(process.stdout, 0);
  process.stdout.write(
    `${C.cyan}[${"█".repeat(f)}${" ".repeat(w - f)}] ${p}% ${label}${C.r}`
  );
  if (p >= 100) process.stdout.write("\n");
}

/* ============================================================
   CLI FLAGS
============================================================ */
const FLAGS = process.argv.slice(2);
const MODE_GUILD = FLAGS.includes("--guild");
const MODE_DRY = FLAGS.includes("--dry");
const MODE_CLEAR = FLAGS.includes("--clear");
const MODE_EXPORT = FLAGS.includes("--export");

/* ============================================================
   ENV
============================================================ */
banner();
log("BOOT", "Starting Nejuki OPS Deploy Engine", C.magenta);

const { TOKEN, CLIENT_ID, GUILD_ID, DEPLOY_WEBHOOK } = process.env;

if (!TOKEN || !CLIENT_ID) {
  log("FATAL", "Missing TOKEN or CLIENT_ID", C.red);
  process.exit(1);
}

if (MODE_GUILD && !GUILD_ID) {
  log("FATAL", "Guild mode enabled but GUILD_ID missing", C.red);
  process.exit(1);
}

/* ============================================================
   PATH
============================================================ */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COMMANDS_DIR = path.join(__dirname, "commands");

/* ============================================================
   SCAN FILES
============================================================ */
function scan(dir) {
  let r = [];
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const s = fs.statSync(full);
    if (s.isDirectory()) r = r.concat(scan(full));
    else if (f.endsWith(".js")) r.push(full);
  }
  return r;
}

/* ============================================================
   HASH
============================================================ */
function hash(obj) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(obj))
    .digest("hex")
    .slice(0, 12);
}

/* ============================================================
   LOAD COMMANDS
============================================================ */
const COMMANDS = [];
const META = {
  invalid: [],
  failed: [],
  duplicate: [],
};

async function loadCommands() {
  log("SCAN", "Scanning command folders...", C.cyan);

  if (!fs.existsSync(COMMANDS_DIR)) {
    log("FATAL", "commands/ directory not found", C.red);
    process.exit(1);
  }

  const files = scan(COMMANDS_DIR);
  log("SCAN", `Found ${files.length} files`, C.cyan);

  const nameSet = new Set();
  let idx = 0;

  for (const f of files) {
    idx++;
    progress(Math.round((idx / files.length) * 100), "Loading");

    const rel = path.relative(COMMANDS_DIR, f);

    try {
      const mod = await import(pathToFileURL(f) + `?v=${Date.now()}`);
      const cmd = mod.default;

      if (!cmd?.data?.toJSON || typeof cmd.execute !== "function") {
        META.invalid.push(rel);
        continue;
      }

      const json = cmd.data.toJSON();

      if (!json.name || !json.description) {
        META.invalid.push(rel);
        continue;
      }

      if (nameSet.has(json.name)) {
        META.duplicate.push(json.name);
        continue;
      }

      nameSet.add(json.name);
      COMMANDS.push(json);
    } catch (e) {
      META.failed.push(rel);
    }
  }

  log("LOAD", `Valid commands: ${COMMANDS.length}`, C.green);
}

/* ============================================================
   REST
============================================================ */
const rest = new REST({ version: "10" }).setToken(TOKEN);

/* ============================================================
   FETCH OLD
============================================================ */
async function fetchOld() {
  try {
    const route = MODE_GUILD
      ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
      : Routes.applicationCommands(CLIENT_ID);
    return await rest.get(route);
  } catch {
    return [];
  }
}

/* ============================================================
   DIFF
============================================================ */
function diff(oldList, newList) {
  const oldNames = new Set(oldList.map(c => c.name));
  const newNames = new Set(newList.map(c => c.name));

  const added = [];
  const removed = [];

  for (const n of newNames) if (!oldNames.has(n)) added.push(n);
  for (const n of oldNames) if (!newNames.has(n)) removed.push(n);

  return { added, removed };
}

/* ============================================================
   DEPLOY
============================================================ */
async function deploy(old) {
  log("MODE", MODE_GUILD ? "GUILD" : "GLOBAL", C.cyan);
  log("MODE", MODE_DRY ? "DRY RUN" : "LIVE", MODE_DRY ? C.yellow : C.green);

  if (MODE_DRY) return "0.00";

  const route = MODE_GUILD
    ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
    : Routes.applicationCommands(CLIENT_ID);

  const start = Date.now();
  await rest.put(route, { body: COMMANDS });
  return ((Date.now() - start) / 1000).toFixed(2);
}

/* ============================================================
   EXPORT REPORT
============================================================ */
function exportJSON(diffData, time) {
  if (!MODE_EXPORT) return;

  const out = {
    date: new Date().toISOString(),
    mode: MODE_GUILD ? "guild" : "global",
    commands: COMMANDS.length,
    diff: diffData,
    meta: META,
    time,
  };

  const file = path.join(process.cwd(), `deploy-report-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 2));
  log("EXPORT", `Saved report -> ${file}`, C.green);
}

/* ============================================================
   WEBHOOK
============================================================ */
async function webhook(time, diffData) {
  if (!DEPLOY_WEBHOOK) return;

  const payload = {
    username: "Nejuki OPS",
    embeds: [
      {
        title: "🚀 Deploy Completed",
        color: 0x7c3aed,
        fields: [
          { name: "Mode", value: MODE_GUILD ? "GUILD" : "GLOBAL", inline: true },
          { name: "Commands", value: String(COMMANDS.length), inline: true },
          { name: "Time", value: `${time}s`, inline: true },
          { name: "Added", value: diffData.added.join(", ") || "None" },
          { name: "Removed", value: diffData.removed.join(", ") || "None" },
        ],
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    await fetch(DEPLOY_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    log("WEBHOOK", "Report sent", C.green);
  } catch {
    log("WEBHOOK", "Send failed", C.yellow);
  }
}

/* ============================================================
   FINAL REPORT
============================================================ */
function report(time, diffData) {
  console.log("\n");
  log("REPORT", "Deployment Summary", C.cyan);
  log("REPORT", `Commands : ${COMMANDS.length}`, C.green);
  log("REPORT", `Added    : ${diffData.added.length}`, C.green);
  log("REPORT", `Removed  : ${diffData.removed.length}`, C.yellow);
  log("REPORT", `Invalid  : ${META.invalid.length}`, META.invalid.length ? C.yellow : C.gray);
  log("REPORT", `Failed   : ${META.failed.length}`, META.failed.length ? C.red : C.gray);
  log("REPORT", `Duplicate: ${META.duplicate.length}`, META.duplicate.length ? C.red : C.gray);
  log("REPORT", `Time     : ${time}s`, C.magenta);
  console.log("\n");
}

/* ============================================================
   PIPELINE
============================================================ */
(async () => {
  const startAll = Date.now();

  await loadCommands();
  if (!COMMANDS.length) {
    log("FATAL", "No valid commands found", C.red);
    process.exit(1);
  }

  const old = await fetchOld();
  const diffData = diff(old, COMMANDS);

  log("DIFF", `Added: ${diffData.added.length}`, C.green);
  log("DIFF", `Removed: ${diffData.removed.length}`, C.yellow);

  const deployTime = await deploy(old);
  const total = ((Date.now() - startAll) / 1000).toFixed(2);

  report(total, diffData);
  exportJSON(diffData, total);
  await webhook(deployTime, diffData);
})();
