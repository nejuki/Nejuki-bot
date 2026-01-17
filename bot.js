/* ============================================================
 * NEJUKI BOT — OPS CORE RUNTIME vNEXT
 * ============================================================ */

import fs from "fs";
import path from "path";
import os from "os";
import readline from "readline";
import dotenv from "dotenv";
import chokidar from "chokidar";
import { fileURLToPath, pathToFileURL } from "url";
import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  ActivityType,
  WebhookClient,
} from "discord.js";

/* ================= ENV ================= */

dotenv.config();

const ENV = {
  TOKEN: process.env.TOKEN,
  STATUS_WEBHOOK: process.env.STATUS_WEBHOOK,
};

if (!ENV.TOKEN) {
  console.error("❌ TOKEN missing in .env");
  process.exit(1);
}

/* ================= PATH ================= */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ================= COLOR ================= */

const C = {
  r: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
  bold: "\x1b[1m",
};

/* ================= LOG ================= */

function ts() {
  return new Date().toLocaleTimeString("vi-VN", { hour12: false });
}

function log(type, scope, msg, color = C.cyan) {
  console.log(
    `${C.gray}${ts()}${C.r} ${color}${type.padEnd(7)}${C.r} ${C.gray}[${scope}]${C.r} ${msg}`
  );
}

/* ================= LOGO ================= */

function banner() {
  console.clear();
  console.log(C.magenta + C.bold);
  console.log(" ███╗   ██╗███████╗     ██╗██╗   ██╗██╗  ██╗██╗");
  console.log(" ████╗  ██║██╔════╝     ██║██║   ██║██║ ██╔╝██║");
  console.log(" ██╔██╗ ██║█████╗       ██║██║   ██║█████╔╝ ██║");
  console.log(" ██║╚██╗██║██╔══╝  ██   ██║██║   ██║██╔═██╗ ██║");
  console.log(" ██║ ╚████║███████╗╚█████╔╝╚██████╔╝██║  ██╗██║");
  console.log(" ╚═╝  ╚═══╝╚══════╝ ╚════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝");
  console.log(C.cyan + "        NEJUKI BOT — OPS CORE\n" + C.r);
}

/* ================= PROGRESS ================= */

function progress(p, label = "") {
  const w = 28;
  const f = Math.round((p / 100) * w);
  readline.cursorTo(process.stdout, 0);
  process.stdout.write(
    `${C.cyan}[${"█".repeat(f)}${" ".repeat(w - f)}] ${p}% ${label}${C.r}`
  );
  if (p >= 100) process.stdout.write("\n");
}

async function step(a, b, label, delay = 20) {
  for (let i = a; i <= b; i++) {
    progress(i, label);
    await new Promise(r => setTimeout(r, delay));
  }
}

/* ================= SAFE IMPORT ================= */

async function smartImport(fp) {
  try {
    const m = await import(pathToFileURL(fp) + `?v=${Date.now()}`);
    return m.default ?? m;
  } catch {
    const { createRequire } = await import("module");
    const r = createRequire(import.meta.url);
    const m = r(fp);
    return m.default ?? m;
  }
}

/* ================= CLIENT ================= */

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User],
});

client.slash = new Collection();
client.prefix = new Collection();

/* ================= SCAN ================= */

function scan(dir) {
  let res = [];
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const s = fs.statSync(full);
    if (s.isDirectory()) res = res.concat(scan(full));
    else if (f.endsWith(".js")) res.push(full);
  }
  return res;
}

/* ================= LOAD PREFIX ================= */

async function loadPrefix() {
  const dir = path.join(__dirname, "prefix");
  let ok = 0;

  if (!fs.existsSync(dir)) return ok;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      const name = cmd.name || cmd.config?.name;
      const run = cmd.execute || cmd.run;

      if (!name || typeof run !== "function") continue;

      client.prefix.set(name, { ...cmd, run });
      for (const a of cmd.aliases || []) client.prefix.set(a, { ...cmd, run });

      ok++;
    } catch {}
  }
  log("LOAD", "PREFIX", `Loaded ${ok}`);
  return ok;
}

/* ================= LOAD SLASH ================= */

async function loadSlash() {
  const dir = path.join(__dirname, "commands");
  let ok = 0;

  if (!fs.existsSync(dir)) return ok;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      const data = cmd.data || cmd.command || cmd.builder;
      const run = cmd.execute || cmd.run;

      if (!data?.name || typeof run !== "function") continue;

      client.slash.set(data.name, { ...cmd, run });
      ok++;
    } catch {}
  }
  log("LOAD", "SLASH", `Loaded ${ok}`);
  return ok;
}

/* ================= LOAD EVENTS ================= */

async function loadEvents() {
  const dir = path.join(__dirname, "events");
  let ok = 0;

  if (!fs.existsSync(dir)) return ok;

  for (const f of scan(dir)) {
    try {
      const ev = await smartImport(f);
      const name = ev.name;
      const run = ev.execute || ev.run;

      if (!name || typeof run !== "function") continue;

      client.on(name, (...a) => run(client, ...a));
      ok++;
    } catch {}
  }
  log("LOAD", "EVENT", `Loaded ${ok}`);
  return ok;
}

/* ================= HOT RELOAD ================= */

function hotReload() {
  const watch = ["commands", "prefix", "events"].map(d => path.join(__dirname, d));
  chokidar.watch(watch).on("change", async fp => {
    log("RELOAD", "HOT", path.basename(fp));
    if (fp.includes("commands")) await loadSlash();
    if (fp.includes("prefix")) await loadPrefix();
  });
}

/* ================= HANDLERS ================= */

client.on("interactionCreate", async i => {
  if (!i.isChatInputCommand()) return;
  const cmd = client.slash.get(i.commandName);
  if (!cmd) return;
  try {
    await cmd.run(i, client);
  } catch (e) {
    log("ERR", "SLASH", i.commandName, C.red);
    console.error(e);
  }
});

const PREFIX = "nej!";
client.on("messageCreate", async m => {
  if (m.author.bot || !m.content.startsWith(PREFIX)) return;
  const args = m.content.slice(PREFIX.length).trim().split(/\s+/);
  const name = args.shift().toLowerCase();
  const cmd = client.prefix.get(name);
  if (!cmd) return;
  try {
    await cmd.run(client, m, args);
  } catch (e) {
    log("ERR", "PREFIX", name, C.red);
    console.error(e);
  }
});

/* ================= MONITOR ================= */

function monitor() {
  setInterval(() => {
    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const cpu = os.loadavg()[0].toFixed(2);
    log("STAT", "SYS", `RAM ${mem}MB | CPU ${cpu}`);
  }, 30_000);
}

/* ================= READY ================= */

client.once("ready", async () => {
  log("READY", "CLIENT", client.user.tag, C.green);
  client.user.setPresence({
    activities: [{ name: "DailyVibes", type: ActivityType.Listening }],
    status: "dnd",
  });
  monitor();

  if (ENV.STATUS_WEBHOOK) {
    try {
      const wh = new WebhookClient({ url: ENV.STATUS_WEBHOOK });
      await wh.send(`🟢 **Nejuki Bot Online**\nGuilds: ${client.guilds.cache.size}`);
    } catch {}
  }
});

/* ================= BOOT ================= */

(async () => {
  banner();
  log("BOOT", "SYSTEM", "Initializing...", C.magenta);

  await step(0, 25, "PREFIX");
  await loadPrefix();

  await step(25, 55, "SLASH");
  await loadSlash();

  await step(55, 75, "EVENT");
  await loadEvents();

  hotReload();

  await step(75, 100, "LOGIN");
  await client.login(ENV.TOKEN);
})();

/* ================= SAFETY ================= */

process.on("unhandledRejection", e => {
  log("FATAL", "PROCESS", "UnhandledRejection", C.red);
  console.error(e);
});

process.on("uncaughtException", e => {
  log("FATAL", "PROCESS", "UncaughtException", C.red);
  console.error(e);
  process.exit(1);
});
