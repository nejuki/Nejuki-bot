/* ============================================================
 * NEJUKI BOT — OPS CORE RUNTIME vNEXT++
 * Discord.js v14 | Node v24 | ESM
 * Voice 24/7 | Hot Reload | Multi Guild | Pro Logger
 * ============================================================ */

import fs from "fs";
import path from "path";
import os from "os";
import dotenv from "dotenv";
import chokidar from "chokidar";
import readline from "readline";
import { fileURLToPath, pathToFileURL } from "url";
import { Readable } from "stream";

import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  ActivityType,
  WebhookClient,
} from "discord.js";

import {
  joinVoiceChannel,
  getVoiceConnection,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
} from "@discordjs/voice";

import prism from "prism-media";

/* ================= ENV ================= */

dotenv.config();

const ENV = {
  TOKEN: process.env.TOKEN,
  PREFIX: process.env.PREFIX || "nej!",
  STATUS_WEBHOOK: process.env.STATUS_WEBHOOK,
  CUSTOM_STATUS: process.env.CUSTOM_STATUS || "discord.gg/dailyvibes",
};

if (!ENV.TOKEN) {
  console.error("❌ TOKEN missing in .env");
  process.exit(1);
}

/* ================= PATH ================= */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ================= COLORS ================= */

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

/* ================= LOGGER ================= */

function ts() {
  return new Date().toLocaleTimeString("vi-VN", { hour12: false });
}

function log(level, scope, msg, color = C.cyan) {
  console.log(
    `${C.gray}${ts()}${C.r} ${color}${level.padEnd(7)}${C.r} ${C.gray}[${scope}]${C.r} ${msg}`
  );
}

const Logger = {
  info: (s, m) => log("INFO", s, m, C.cyan),
  ok: (s, m) => log("OK", s, m, C.green),
  warn: (s, m) => log("WARN", s, m, C.yellow),
  err: (s, m) => log("ERROR", s, m, C.red),
  sys: (s, m) => log("SYS", s, m, C.magenta),
};

/* ================= BANNER ================= */

function banner() {
  console.clear();
  console.log(C.magenta + C.bold);
  console.log(" ███╗   ██╗███████╗     ██╗██╗   ██╗██╗  ██╗██╗");
  console.log(" ████╗  ██║██╔════╝     ██║██║   ██║██║ ██╔╝██║");
  console.log(" ██╔██╗ ██║█████╗       ██║██║   ██║█████╔╝ ██║");
  console.log(" ██║╚██╗██║██╔══╝  ██   ██║██║   ██║██╔═██╗ ██║");
  console.log(" ██║ ╚████║███████╗╚█████╔╝╚██████╔╝██║  ██╗██║");
  console.log(" ╚═╝  ╚═══╝╚══════╝ ╚════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝");
  console.log(C.cyan + "        NEJUKI BOT — OPS CORE vNEXT++\n" + C.r);
}

/* ================= PROGRESS ================= */

function progress(p, label = "") {
  const w = 30;
  const f = Math.round((p / 100) * w);
  readline.cursorTo(process.stdout, 0);
  process.stdout.write(
    `${C.cyan}[${"█".repeat(f)}${" ".repeat(w - f)}] ${p}% ${label}${C.r}`
  );
  if (p >= 100) process.stdout.write("\n");
}

async function step(a, b, label, delay = 10) {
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
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User],
});

client.slash = new Collection();
client.prefix = new Collection();

/* ================= SCAN ================= */

function scan(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;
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
  client.prefix.clear();
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      const name = cmd.name || cmd.config?.name;
      const run = cmd.execute || cmd.run;
      if (!name || typeof run !== "function") continue;

      client.prefix.set(name, { ...cmd, run });
      for (const a of cmd.aliases || []) client.prefix.set(a, { ...cmd, run });
      ok++;
    } catch (e) {
      Logger.err("PREFIX", path.basename(f));
      console.error(e);
    }
  }

  Logger.ok("PREFIX", `Loaded ${ok}`);
  return ok;
}

/* ================= LOAD SLASH ================= */

async function loadSlash() {
  const dir = path.join(__dirname, "commands");
  client.slash.clear();
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      const data = cmd.data || cmd.command || cmd.builder;
      const run = cmd.execute || cmd.run;
      if (!data?.name || typeof run !== "function") continue;

      client.slash.set(data.name, { ...cmd, run });
      ok++;
    } catch (e) {
      Logger.err("SLASH", path.basename(f));
      console.error(e);
    }
  }

  Logger.ok("SLASH", `Loaded ${ok}`);
  return ok;
}

/* ================= LOAD EVENTS ================= */

async function loadEvents() {
  const dir = path.join(__dirname, "events");
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const ev = await smartImport(f);
      const name = ev.name;
      const run = ev.execute || ev.run;
      if (!name || typeof run !== "function") continue;

      client.removeAllListeners(name);
    client.removeAllListeners(name);
    client.on(name, (...a) => run(...a));
      ok++;
    } catch (e) {
      Logger.err("EVENT", path.basename(f));
      console.error(e);
    }
  }

  Logger.ok("EVENT", `Loaded ${ok}`);
  return ok;
}

/* ================= HOT RELOAD ================= */

function hotReload() {
  const watch = ["commands", "prefix", "events"].map(d => path.join(__dirname, d));

  chokidar.watch(watch, { ignoreInitial: true }).on("change", async fp => {
    Logger.warn("HOT", `Reload ${path.basename(fp)}`);
    try {
      if (fp.includes("commands")) await loadSlash();
      if (fp.includes("prefix")) await loadPrefix();
      if (fp.includes("events")) await loadEvents();
    } catch (e) {
      Logger.err("HOT", "Reload failed");
      console.error(e);
    }
  });
}

/* ================= MONITOR ================= */

function monitor() {
  setInterval(() => {
    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const cpu = os.loadavg()[0].toFixed(2);
    const up = Math.floor(process.uptime() / 60);
    Logger.sys("STAT", `RAM ${mem}MB | CPU ${cpu} | Uptime ${up}m | Guilds ${client.guilds.cache.size}`);
  }, 30_000);
}

/* ================= VOICE 24/7 ================= */

const voicePlayers = new Map();

function parseVoiceList() {
  if (!process.env.VOICE_247) return [];
  return process.env.VOICE_247
    .split(",")
    .map(x => x.trim())
    .map(p => {
      const [g, c] = p.split(":");
      return { guildId: g, channelId: c };
    })
    .filter(x => x.guildId && x.channelId);
}

function createSilentPlayer() {
  const opus = new prism.opus.Encoder({ rate: 48000, channels: 2, frameSize: 960 });
  const silence = Buffer.alloc(3840);

  const stream = new Readable({
    read() { this.push(silence); },
  });

  const resource = createAudioResource(stream.pipe(opus));
  const player = createAudioPlayer();
  player.play(resource);

  player.on(AudioPlayerStatus.Idle, () => player.play(resource));
  return player;
}

async function connectVoice(guildId, channelId) {
  try {
    const guild = await client.guilds.fetch(guildId);
    const channel = await guild.channels.fetch(channelId);

    if (!channel || channel.type !== 2) {
      Logger.err("VOICE", `Invalid channel ${channelId}`);
      return;
    }

    let conn = getVoiceConnection(guildId);

    if (!conn) {
      conn = joinVoiceChannel({
        channelId: channel.id,
        guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator,
        selfDeaf: true,
      });
      Logger.ok("VOICE", `${guild.name} → ${channel.name}`);
    }

    let player = voicePlayers.get(guildId);
    if (!player) {
      player = createSilentPlayer();
      voicePlayers.set(guildId, player);
    }

    conn.subscribe(player);

    conn.on(VoiceConnectionStatus.Disconnected, () => {
      Logger.warn("VOICE", `Reconnect ${guild.name}`);
      setTimeout(() => connectVoice(guildId, channelId), 5000);
    });

  } catch (e) {
    Logger.err("VOICE", `Connect fail ${guildId}`);
    console.error(e);
    setTimeout(() => connectVoice(guildId, channelId), 10_000);
  }
}

async function startVoice247() {
  const list = parseVoiceList();
  if (!list.length) return Logger.warn("VOICE", "No VOICE_247 config");
  for (const v of list) await connectVoice(v.guildId, v.channelId);
}

/* ================= READY ================= */

client.once("ready", async () => {
  Logger.ok("CLIENT", `Logged in as ${client.user.tag}`);

  client.user.setPresence({
    status: "dnd",
    activities: [
      { name: ENV.CUSTOM_STATUS, type: ActivityType.Custom },
      { name: "DailyVibes", type: ActivityType.Listening },
    ],
  });

  monitor();
  await startVoice247();

  if (ENV.STATUS_WEBHOOK) {
    try {
      const wh = new WebhookClient({ url: ENV.STATUS_WEBHOOK });
      await wh.send(`🟢 **Nejuki Online** | Guilds: ${client.guilds.cache.size}`);
    } catch {}
  }
});

/* ================= BOOT ================= */

(async () => {
  banner();
  Logger.sys("BOOT", "Starting OPS CORE...");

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

process.on("SIGINT", () => {
  Logger.warn("SYSTEM", "Shutting down...");
  process.exit(0);
});

process.on("unhandledRejection", e => {
  Logger.err("PROCESS", "UnhandledRejection");
  console.error(e);
});

process.on("uncaughtException", e => {
  Logger.err("PROCESS", "UncaughtException");
  console.error(e);
  process.exit(1);
});
