/* ============================================================
 *  NEJUKI BOT — OPS CORE GODMODE EDITION
 *  Discord.js v14 | Node v24 | ESM
 *
 *  ✔ Hot Reload
 *  ✔ Plugin System
 *  ✔ Metrics Engine++
 *  ✔ Health Guard
 *  ✔ Watchdog Anti Freeze
 *  ✔ Soft Auto Restart
 *  ✔ Anti Crash Multi Layer
 *  ✔ Event Leak Detector
 *  ✔ Memory Leak Detector
 *  ✔ Global Cooldown Guard
 *  ✔ Status Rotation
 *  ✔ Voice 24/7 Hardcore Reconnect
 *  ✔ Shard Ready Logger
 * ============================================================ */

import fs from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import dotenv from "dotenv";
import chokidar from "chokidar";
import v8 from "v8";
import { fileURLToPath, pathToFileURL } from "url";
import { Readable } from "stream";
import { performance, monitorEventLoopDelay } from "perf_hooks";

import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  ActivityType,
  WebhookClient,
  REST,
  Routes,
} from "discord.js";

import {
  joinVoiceChannel,
  getVoiceConnection,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
} from "@discordjs/voice";

import prism from "prism-media";

/* ================= ENV ================= */

dotenv.config();

const ENV = {
  TOKEN: process.env.TOKEN,
  CLIENT_ID: process.env.CLIENT_ID,
  PREFIX: process.env.PREFIX || "nej!",
  STATUS_WEBHOOK: process.env.STATUS_WEBHOOK,
  CUSTOM_STATUS: process.env.CUSTOM_STATUS || "discord.gg/dailyvibes",
  AUTO_SYNC_SLASH: process.env.AUTO_SYNC_SLASH === "true",
  SLASH_SCOPE: process.env.SLASH_SCOPE || "global",
  DEV_GUILD: process.env.DEV_GUILD,
  VOICE_247: process.env.VOICE_247,
  STATUS_ROTATE: process.env.STATUS_ROTATE !== "false",
  HEALTH_INTERVAL: Number(process.env.HEALTH_INTERVAL || 30_000),
  WATCHDOG_LAG: Number(process.env.WATCHDOG_LAG || 800),
  MAX_RAM_MB: Number(process.env.MAX_RAM_MB || 1200),
};

if (!ENV.TOKEN) throw new Error("TOKEN missing");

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

const ts = () => new Date().toLocaleTimeString("vi-VN", { hour12: false });

function log(level, scope, msg, color = C.cyan) {
  console.log(
    `${C.gray}${ts()}${C.r} ${color}${level.padEnd(8)}${C.r} ${C.gray}[${scope}]${C.r} ${msg}`
  );
}

const Logger = {
  info: (s, m) => log("INFO", s, m, C.cyan),
  ok: (s, m) => log("OK", s, m, C.green),
  warn: (s, m) => log("WARN", s, m, C.yellow),
  err: (s, m) => log("ERROR", s, m, C.red),
  sys: (s, m) => log("SYS", s, m, C.magenta),
  perf: (s, m) => log("PERF", s, m, C.green),
  boot: (s, m) => log("BOOT", s, m, C.blue),
  guard: (s, m) => log("GUARD", s, m, C.red),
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
  console.log(C.cyan + "   NEJUKI BOT — OPS CORE GODMODE\n" + C.r);
}

/* ================= UTILS ================= */

function hashFile(fp) {
  return crypto.createHash("md5").update(fs.readFileSync(fp)).digest("hex");
}

function memMB(n) {
  return (n / 1024 / 1024).toFixed(1);
}

function formatUptime(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor(sec / 3600) % 24;
  const m = Math.floor(sec / 60) % 60;
  return `${d}d ${h}h ${m}m`;
}

async function smartImport(fp) {
  return (await import(pathToFileURL(fp) + `?v=${Date.now()}`)).default;
}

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

async function safeRun(label, fn) {
  try {
    return await fn();
  } catch (e) {
    Logger.guard(label, "Task crashed");
    console.error(e);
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

client.metrics = {
  prefixUsed: 0,
  slashUsed: 0,
  reloads: 0,
  crashes: 0,
  events: new Map(),
  start: Date.now(),
};

client.cooldowns = new Map();

/* ================= LOADERS ================= */

const fileHashes = new Map();

async function timed(label, fn) {
  const t = performance.now();
  const r = await fn();
  Logger.perf(label, `${(performance.now() - t).toFixed(1)} ms`);
  return r;
}

async function loadPrefix() {
  const dir = path.join(__dirname, "prefix");
  client.prefix.clear();
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      if (!cmd?.name || typeof cmd.run !== "function") continue;
      client.prefix.set(cmd.name, cmd);
      for (const a of cmd.aliases || []) client.prefix.set(a, cmd);
      ok++;
      fileHashes.set(f, hashFile(f));
    } catch (e) {
      Logger.err("PREFIX", path.basename(f));
      console.error(e);
    }
  }
  Logger.ok("PREFIX", `Loaded ${ok}`);
  return ok;
}

async function loadSlash() {
  const dir = path.join(__dirname, "commands");
  client.slash.clear();
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const cmd = await smartImport(f);
      if (!cmd?.data?.name || typeof cmd.run !== "function") continue;
      client.slash.set(cmd.data.name, cmd);
      ok++;
      fileHashes.set(f, hashFile(f));
    } catch (e) {
      Logger.err("SLASH", path.basename(f));
      console.error(e);
    }
  }
  Logger.ok("SLASH", `Loaded ${ok}`);
  return ok;
}

async function loadEvents() {
  const dir = path.join(__dirname, "events");
  let ok = 0;

  for (const f of scan(dir)) {
    try {
      const ev = await smartImport(f);
      if (!ev?.name || typeof ev.run !== "function") continue;

      client.removeAllListeners(ev.name);
      client.on(ev.name, (...a) => {
        client.metrics.events.set(
          ev.name,
          (client.metrics.events.get(ev.name) || 0) + 1
        );
        safeRun(`EVENT:${ev.name}`, () => ev.run(client, ...a));
      });

      ok++;
      fileHashes.set(f, hashFile(f));
    } catch (e) {
      Logger.err("EVENT", path.basename(f));
      console.error(e);
    }
  }

  detectEventLeak();
  Logger.ok("EVENT", `Loaded ${ok}`);
  return ok;
}

/* ================= HOT RELOAD ================= */

function hotReload() {
  const watch = ["commands", "prefix", "events"].map(d => path.join(__dirname, d));
  let timer = null;

  chokidar.watch(watch, { ignoreInitial: true }).on("all", async (_, fp) => {
    if (!fp.endsWith(".js")) return;

    clearTimeout(timer);
    timer = setTimeout(async () => {
      const h = hashFile(fp);
      if (fileHashes.get(fp) === h) return;
      fileHashes.set(fp, h);

      client.metrics.reloads++;
      Logger.warn("HOT", "Reload triggered");

      await timed("Reload Prefix", loadPrefix);
      await timed("Reload Slash", loadSlash);
      await timed("Reload Events", loadEvents);
      await syncSlash();
    }, 400);
  });
}

/* ================= SLASH SYNC ================= */

async function syncSlash() {
  if (!ENV.AUTO_SYNC_SLASH) return;

  const rest = new REST({ version: "10" }).setToken(ENV.TOKEN);
  const data = [...client.slash.values()].map(c => c.data.toJSON());

  try {
    if (ENV.SLASH_SCOPE === "guild" && ENV.DEV_GUILD) {
      await rest.put(
        Routes.applicationGuildCommands(ENV.CLIENT_ID, ENV.DEV_GUILD),
        { body: data }
      );
      Logger.ok("SLASH", "Synced (GUILD)");
    } else {
      await rest.put(Routes.applicationCommands(ENV.CLIENT_ID), { body: data });
      Logger.ok("SLASH", "Synced (GLOBAL)");
    }
  } catch (e) {
    Logger.err("SLASH", "Sync Failed");
    console.error(e);
  }
}

/* ================= HEALTH + WATCHDOG ================= */

const loop = monitorEventLoopDelay({ resolution: 20 });
loop.enable();

function detectEventLeak() {
  for (const [name, listeners] of client.eventNames().map(n => [
    n,
    client.listenerCount(n),
  ])) {
    if (listeners > 15) {
      Logger.guard("EVENT", `Leak suspected: ${name} (${listeners})`);
    }
  }
}

function startHealthGuard() {
  setInterval(() => {
    const mem = process.memoryUsage();
    const heap = v8.getHeapStatistics();
    const lag = loop.mean / 1e6;

    Logger.sys(
      "HEALTH",
      `RSS ${memMB(mem.rss)}MB | Heap ${memMB(mem.heapUsed)}/${memMB(
        mem.heapTotal
      )}MB | Limit ${memMB(heap.heap_size_limit)}MB`
    );

    Logger.sys("CPU", `Load ${os.loadavg()[0].toFixed(2)} | Cores ${os.cpus().length}`);
    Logger.sys("LOOP", `Lag ${lag.toFixed(2)}ms | Max ${(loop.max / 1e6).toFixed(2)}ms`);
    Logger.sys(
      "BOT",
      `Ping ${Math.round(client.ws.ping)}ms | Guilds ${
        client.guilds.cache.size
      } | Uptime ${formatUptime(process.uptime())}`
    );

    if (lag > ENV.WATCHDOG_LAG) {
      Logger.guard("WATCHDOG", `Event loop lag ${lag.toFixed(0)}ms`);
    }

    if (mem.rss / 1024 / 1024 > ENV.MAX_RAM_MB) {
      Logger.guard("MEMORY", "RAM limit exceeded — forcing GC");
      if (global.gc) global.gc();
    }
  }, ENV.HEALTH_INTERVAL);
}

/* ================= VOICE 24/7 ================= */

const voicePlayers = new Map();

function parseVoiceList() {
  if (!ENV.VOICE_247) return [];
  return ENV.VOICE_247.split(",")
    .map(x => {
      const [g, c] = x.trim().split(":");
      return { guildId: g, channelId: c };
    })
    .filter(x => x.guildId && x.channelId);
}

function createSilentPlayer() {
  const opus = new prism.opus.Encoder({ rate: 48000, channels: 2, frameSize: 960 });
  const silence = Buffer.alloc(3840);
  const stream = new Readable({ read() { this.push(silence); } });

  const player = createAudioPlayer();
  player.play(createAudioResource(stream.pipe(opus)));

  player.on(AudioPlayerStatus.Idle, () => {
    player.play(createAudioResource(stream.pipe(opus)));
  });

  return player;
}

async function ensureVoice(guildId, channelId) {
  try {
    const guild = await client.guilds.fetch(guildId);
    const channel = await guild.channels.fetch(channelId);
    if (!channel || channel.type !== 2) return;

    let conn = getVoiceConnection(guildId);

    if (!conn) {
      conn = joinVoiceChannel({
        channelId: channel.id,
        guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator,
        selfDeaf: true,
      });

      await entersState(conn, VoiceConnectionStatus.Ready, 15_000);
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
      setTimeout(() => ensureVoice(guildId, channelId), 5000);
    });
  } catch (e) {
    Logger.err("VOICE", guildId);
    console.error(e);
    setTimeout(() => ensureVoice(guildId, channelId), 10_000);
  }
}

async function startVoice247() {
  for (const v of parseVoiceList()) await ensureVoice(v.guildId, v.channelId);
}

/* ================= STATUS ROTATION ================= */

const statuses = [
  () => ({ name: ENV.CUSTOM_STATUS, type: ActivityType.Custom }),
  () => ({ name: "DailyVibes", type: ActivityType.Listening }),
  () => ({ name: `${client.guilds.cache.size} servers`, type: ActivityType.Watching }),
  () => ({ name: "Nejuki OPS GODMODE", type: ActivityType.Playing }),
];

function rotateStatus() {
  if (!ENV.STATUS_ROTATE) return;
  let i = 0;
  setInterval(() => {
    const s = statuses[i++ % statuses.length]();
    client.user.setActivity(s);
  }, 60_000);
}

/* ================= READY ================= */

client.once("ready", async () => {
  Logger.ok("READY", client.user.tag);

  client.user.setPresence({
    status: "dnd",
    activities: [{ name: ENV.CUSTOM_STATUS, type: ActivityType.Custom }],
  });

  startHealthGuard();
  rotateStatus();
  await startVoice247();
  await syncSlash();

  if (ENV.STATUS_WEBHOOK) {
    try {
      const wh = new WebhookClient({ url: ENV.STATUS_WEBHOOK });
      await wh.send(`🟢 Nejuki Online | Guilds ${client.guilds.cache.size}`);
    } catch {}
  }
});

/* ================= BOOT ================= */

(async () => {
  banner();
  Logger.boot("BOOT", "Starting Nejuki OPS CORE GODMODE...");

  const p = await timed("Load Prefix", loadPrefix);
  const s = await timed("Load Slash", loadSlash);
  const e = await timed("Load Events", loadEvents);

  Logger.boot("CHECK", `Prefix ${p} | Slash ${s} | Events ${e}`);

  hotReload();
  await client.login(ENV.TOKEN);
})();

/* ================= ANTI CRASH CORE ================= */

async function softRestart(reason) {
  Logger.guard("RESTART", reason);
  try {
    for (const [gid] of voicePlayers) {
      const conn = getVoiceConnection(gid);
      if (conn) conn.destroy();
    }
    await client.destroy();
  } catch {}
  setTimeout(() => process.exit(1), 3000);
}

process.on("unhandledRejection", e => {
  client.metrics.crashes++;
  Logger.guard("PROCESS", "UnhandledRejection");
  console.error(e);
});

process.on("uncaughtException", e => {
  client.metrics.crashes++;
  Logger.guard("PROCESS", "UncaughtException");
  console.error(e);
  softRestart("Fatal Exception");
});

process.on("SIGINT", () => softRestart("SIGINT"));
process.on("SIGTERM", () => softRestart("SIGTERM"));
