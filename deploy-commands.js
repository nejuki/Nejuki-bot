/* ============================================================================
   NEJUKI BOT — OPS DEPLOY SYSTEM :: ENTERPRISE EDITION v2 (PATCHED)
   Universal Command Loader — Accept ALL export styles
============================================================================ */

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { REST, Routes } from "discord.js";
import fetch from "node-fetch";
import readline from "readline";
import "dotenv/config";

/* ============================================================================ */
/* COLORS */
/* ============================================================================ */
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

/* ============================================================================ */
/* TIME */
/* ============================================================================ */
const now = () => new Date().toLocaleTimeString("vi-VN");
const today = () => new Date().toLocaleDateString("vi-VN");

/* ============================================================================ */
/* FILE LOGGER */
/* ============================================================================ */
const LOG_DIR = path.join(process.cwd(), "logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
const LOG_FILE = path.join(LOG_DIR, `deploy-${Date.now()}.log`);

const stripColor = t => t.replace(/\x1b\[[0-9;]*m/g, "");
const fileLog = t => fs.appendFileSync(LOG_FILE, stripColor(t) + "\n");

/* ============================================================================ */
/* LOGGER */
/* ============================================================================ */
function log(level, tag, msg, color = C.gray) {
  const line =
    `${C.gray}${now()}${C.r} ` +
    `${C.b}${color}[${level}]${C.r} ` +
    `${C.blue}${tag}${C.r} ${msg}`;

  console.log(line);
  fileLog(line);
}

/* ============================================================================ */
/* BANNER */
/* ============================================================================ */
function banner() {
  console.clear();
  console.log(
    `${C.magenta}${C.b}
███╗   ██╗███████╗     ██╗██╗   ██╗██╗  ██╗██╗
████╗  ██║██╔════╝     ██║██║   ██║██║ ██╔╝██║
██╔██╗ ██║█████╗       ██║██║   ██║█████╔╝ ██║
██║╚██╗██║██╔══╝  ██   ██║██║   ██║██╔═██╗ ██║
██║ ╚████║███████╗╚█████╔╝╚██████╔╝██║  ██╗██║
╚═╝  ╚═══╝╚══════╝ ╚════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝
        N E J U K I   O P S   D E P L O Y
${C.r}`
  );
}

/* ============================================================================ */
/* PROGRESS */
/* ============================================================================ */
function progress(p, label = "") {
  const w = 28;
  const f = Math.round((p / 100) * w);
  readline.cursorTo(process.stdout, 0);
  process.stdout.write(
    `${C.cyan}[${"█".repeat(f)}${" ".repeat(w - f)}] ${p}% ${label}${C.r}`
  );
  if (p >= 100) process.stdout.write("\n");
}

/* ============================================================================ */
/* FLAGS */
/* ============================================================================ */
const FLAGS = process.argv.slice(2);
const MODE_GUILD = FLAGS.includes("--guild");
const MODE_DRY = FLAGS.includes("--dry");
const MODE_EXPORT = FLAGS.includes("--export");

/* ============================================================================ */
/* ENV */
/* ============================================================================ */
banner();
log("INFO", "BOOT", "Starting OPS Deploy Engine", C.magenta);

const { TOKEN, CLIENT_ID, GUILD_ID, DEPLOY_WEBHOOK } = process.env;

if (!TOKEN || !CLIENT_ID) {
  log("FATAL", "ENV", "Missing TOKEN or CLIENT_ID", C.red);
  process.exit(1);
}

if (MODE_GUILD && !GUILD_ID) {
  log("FATAL", "ENV", "Guild mode but GUILD_ID missing", C.red);
  process.exit(1);
}

/* ============================================================================ */
/* PATH */
/* ============================================================================ */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COMMANDS_DIR = path.join(__dirname, "commands");

/* ============================================================================ */
/* SCAN */
/* ============================================================================ */
function scan(dir) {
  let out = [];
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const s = fs.statSync(full);
    if (s.isDirectory()) out = out.concat(scan(full));
    else if (f.endsWith(".js")) out.push(full);
  }
  return out;
}

/* ============================================================================ */
/* UNIVERSAL COMMAND RESOLVER */
/* ============================================================================ */
function resolveCommand(mod) {
  if (!mod) return null;

  // default export
  if (mod.default?.data && typeof mod.default.execute === "function")
    return mod.default;

  // named exports
  if (mod.data && typeof mod.execute === "function")
    return mod;

  // nested command
  if (mod.command?.data && typeof mod.command.execute === "function")
    return mod.command;

  // scan all exports
  for (const k of Object.keys(mod)) {
    const v = mod[k];
    if (v?.data && typeof v.execute === "function") return v;
  }

  return null;
}

/* ============================================================================ */
/* META */
/* ============================================================================ */
const COMMANDS = [];
const META = {
  ok: [],
  invalid: [],
  failed: [],
  duplicate: [],
  errors: [],
};

/* ============================================================================ */
/* LOAD COMMANDS */
/* ============================================================================ */
async function loadCommands() {
  log("INFO", "SCAN", "Scanning command directory...", C.cyan);

  if (!fs.existsSync(COMMANDS_DIR)) {
    log("FATAL", "SCAN", "commands/ directory not found", C.red);
    process.exit(1);
  }

  const files = scan(COMMANDS_DIR);
  log("INFO", "SCAN", `Found ${files.length} files`, C.cyan);

  const nameSet = new Set();
  let i = 0;

  for (const file of files) {
    i++;
    progress(Math.round((i / files.length) * 100), "Loading");

    const rel = path.relative(COMMANDS_DIR, file);

    try {
      const mod = await import(pathToFileURL(file) + `?v=${Date.now()}`);
      const cmd = resolveCommand(mod);

      if (!cmd) {
        META.invalid.push(rel);
        log("WARN", "INVALID", `${rel} (no valid export)`, C.yellow);
        continue;
      }

      if (!cmd.data || typeof cmd.execute !== "function") {
        META.invalid.push(rel);
        log("WARN", "INVALID", `${rel} (missing data/execute)`, C.yellow);
        continue;
      }

      if (typeof cmd.data.toJSON !== "function") {
        META.invalid.push(rel);
        log("WARN", "INVALID", `${rel} (data is not SlashCommandBuilder)`, C.yellow);
        continue;
      }

      const json = cmd.data.toJSON();

      if (!json.name || !json.description) {
        META.invalid.push(rel);
        log("WARN", "INVALID", `${rel} (invalid slash structure)`, C.yellow);
        continue;
      }

      if (nameSet.has(json.name)) {
        META.duplicate.push(json.name);
        log("ERROR", "DUPLICATE", json.name, C.red);
        continue;
      }

      nameSet.add(json.name);
      COMMANDS.push(json);
      META.ok.push(json.name);

    } catch (err) {
      META.failed.push(rel);
      META.errors.push({ file: rel, error: err.stack || err.message });
      log("ERROR", "LOAD", rel, C.red);
      log("ERROR", "STACK", err.stack || err.message, C.red);
    }
  }

  log("INFO", "LOAD", `Valid commands: ${COMMANDS.length}`, C.green);
}

/* ============================================================================ */
/* REST */
/* ============================================================================ */
const rest = new REST({ version: "10" }).setToken(TOKEN);

/* ============================================================================ */
/* FETCH OLD */
/* ============================================================================ */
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

/* ============================================================================ */
/* DIFF */
/* ============================================================================ */
function diff(oldList, newList) {
  const oldNames = new Set(oldList.map(c => c.name));
  const newNames = new Set(newList.map(c => c.name));

  return {
    added: [...newNames].filter(n => !oldNames.has(n)),
    removed: [...oldNames].filter(n => !newNames.has(n)),
  };
}

/* ============================================================================ */
/* DEPLOY */
/* ============================================================================ */
async function deploy() {
  log("INFO", "MODE", MODE_GUILD ? "GUILD" : "GLOBAL", C.cyan);
  log("INFO", "MODE", MODE_DRY ? "DRY RUN" : "LIVE", MODE_DRY ? C.yellow : C.green);

  if (MODE_DRY) return "0.00";

  const route = MODE_GUILD
    ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
    : Routes.applicationCommands(CLIENT_ID);

  const start = Date.now();
  await rest.put(route, { body: COMMANDS });
  return ((Date.now() - start) / 1000).toFixed(2);
}

/* ============================================================================ */
/* EXPORT */
/* ============================================================================ */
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
  log("INFO", "EXPORT", `Saved -> ${file}`, C.green);
}

/* ============================================================================ */
/* WEBHOOK REPORT */
/* ============================================================================ */
async function webhookReport(time, diffData) {
  if (!DEPLOY_WEBHOOK) return;

  const errPreview = META.errors
    .slice(0, 5)
    .map(e => `• ${e.file}`)
    .join("\n");

  const payload = {
    username: "Nejuki OPS",
    embeds: [
      {
        title: "🚀 Deploy Completed",
        color: META.failed.length ? 0xef4444 : 0x22c55e,
        fields: [
          { name: "Mode", value: MODE_GUILD ? "GUILD" : "GLOBAL", inline: true },
          { name: "Commands", value: String(COMMANDS.length), inline: true },
          { name: "Time", value: `${time}s`, inline: true },
          { name: "Added", value: diffData.added.join(", ") || "None" },
          { name: "Removed", value: diffData.removed.join(", ") || "None" },
          { name: "Invalid", value: String(META.invalid.length), inline: true },
          { name: "Failed", value: String(META.failed.length), inline: true },
          { name: "Error Files", value: errPreview || "None" },
        ],
        footer: { text: today() },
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
    log("INFO", "WEBHOOK", "Report sent", C.green);
  } catch {
    log("WARN", "WEBHOOK", "Send failed", C.yellow);
  }
}

/* ============================================================================ */
/* FINAL REPORT */
/* ============================================================================ */
function report(time, diffData) {
  console.log("\n");
  log("INFO", "REPORT", "Deployment Summary", C.cyan);
  log("INFO", "REPORT", `Commands : ${COMMANDS.length}`, C.green);
  log("INFO", "REPORT", `Added    : ${diffData.added.length}`, C.green);
  log("INFO", "REPORT", `Removed  : ${diffData.removed.length}`, C.yellow);
  log("INFO", "REPORT", `Invalid  : ${META.invalid.length}`, META.invalid.length ? C.yellow : C.gray);
  log("INFO", "REPORT", `Failed   : ${META.failed.length}`, META.failed.length ? C.red : C.gray);
  log("INFO", "REPORT", `Duplicate: ${META.duplicate.length}`, META.duplicate.length ? C.red : C.gray);
  log("INFO", "REPORT", `Time     : ${time}s`, C.magenta);
  console.log("\n");
}

/* ============================================================================ */
/* PIPELINE */
/* ============================================================================ */
(async () => {
  const startAll = Date.now();

  await loadCommands();

  if (!COMMANDS.length) {
    log("FATAL", "DEPLOY", "No valid commands to deploy", C.red);
    process.exit(1);
  }

  const old = await fetchOld();
  const diffData = diff(old, COMMANDS);

  log("INFO", "DIFF", `Added: ${diffData.added.length}`, C.green);
  log("INFO", "DIFF", `Removed: ${diffData.removed.length}`, C.yellow);

  const deployTime = await deploy();
  const total = ((Date.now() - startAll) / 1000).toFixed(2);

  report(total, diffData);
  exportJSON(diffData, total);
  await webhookReport(deployTime, diffData);

  if (META.failed.length || META.invalid.length) {
    log("WARN", "EXIT", "Deploy completed with warnings/errors", C.yellow);
    process.exit(2);
  }

  process.exit(0);
})();
