/* ============================================================
 * NEJUKI BOT — CORE RUNTIME (OPS GRADE)
 * Auto Compatible: ESM + CommonJS Commands
 * ============================================================ */

import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath, pathToFileURL } from "url";
import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  ActivityType,
} from "discord.js";

/* ============================================================
 * ENV
 * ============================================================ */

dotenv.config();

const ENV = {
  TOKEN: process.env.TOKEN,
  CHANNEL_LOG: process.env.CHANNEL_ID_LOG,
  CHANNEL_DEPLOY: process.env.CHANNEL_ID_DEPLOY,
};

if (!ENV.TOKEN) {
  console.error("✖ TOKEN missing in .env");
  process.exit(1);
}

/* ============================================================
 * PATH
 * ============================================================ */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ============================================================
 * LOGGER
 * ============================================================ */

class Log {
  static C = {
    reset: "\x1b[0m",
    dim: "\x1b[90m",
    ok: "\x1b[32m",
    info: "\x1b[36m",
    warn: "\x1b[33m",
    err: "\x1b[31m",
    boot: "\x1b[35m",
    load: "\x1b[34m",
  };

  static ts() {
    return new Date().toLocaleTimeString("vi-VN", { hour12: false });
  }

  static line() {
    console.log(this.C.dim + "──────────────────────────────────────────────" + this.C.reset);
  }

  static p(level, scope, msg, color) {
    console.log(
      `${this.C.dim}${this.ts()}${this.C.reset} ` +
      `${color}${level.padEnd(7)}${this.C.reset} ` +
      `${this.C.dim}[${scope}]${this.C.reset} ${msg}`
    );
  }

  static boot(msg) { this.p("BOOT", "SYSTEM", msg, this.C.boot); }
  static ok(scope, msg) { this.p("OK", scope, msg, this.C.ok); }
  static info(scope, msg) { this.p("INFO", scope, msg, this.C.info); }
  static warn(scope, msg) { this.p("WARN", scope, msg, this.C.warn); }
  static err(scope, msg) { this.p("ERROR", scope, msg, this.C.err); }
  static load(scope, msg) { this.p("LOAD", scope, msg, this.C.load); }
}

/* ============================================================
 * CLIENT
 * ============================================================ */

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.User],
});

client.prefixCommands = new Collection();
client.slashCommands = new Collection();

/* ============================================================
 * SAFE IMPORT (ESM + CJS)
 * ============================================================ */

async function smartImport(filePath) {
  try {
    const mod = await import(pathToFileURL(filePath));
    return mod.default ?? mod;
  } catch (e) {
    try {
      const mod = await import("module").then(m =>
        m.createRequire(import.meta.url)(filePath)
      );
      return mod.default ?? mod;
    } catch (err) {
      throw err;
    }
  }
}

/* ============================================================
 * DISCORD LOG
 * ============================================================ */

async function sendDiscordLog(channelId, content) {
  if (!channelId) return;
  try {
    const ch = await client.channels.fetch(channelId);
    if (ch?.isTextBased()) await ch.send({ content });
  } catch {}
}

/* ============================================================
 * LOAD PREFIX COMMANDS
 * ============================================================ */

async function loadPrefix() {
  const dir = path.join(__dirname, "prefix");
  let ok = 0, fail = 0;

  if (!fs.existsSync(dir)) {
    Log.warn("PREFIX", "Folder not found");
    return { ok, fail };
  }

  const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"));

  for (const file of files) {
    const filePath = path.join(dir, file);

    try {
      const cmd = await smartImport(filePath);

      const name = cmd?.name || cmd?.config?.name;
      const execute = cmd?.execute || cmd?.run || cmd?.callback;

      if (!name || typeof execute !== "function") {
        Log.warn("PREFIX", `Invalid → ${file}`);
        fail++;
        continue;
      }

      const aliases = cmd.aliases || cmd.config?.aliases || [];

      client.prefixCommands.set(name, { ...cmd, execute });

      for (const a of aliases) {
        client.prefixCommands.set(a, { ...cmd, execute });
      }

      Log.load("PREFIX", `${name} (${aliases.length} alias)`);
      ok++;

    } catch (e) {
      Log.err("PREFIX", `Crash → ${file}`);
      console.error(e);
      fail++;
    }
  }

  Log.info("PREFIX", `Loaded: ${ok} | Failed: ${fail}`);
  return { ok, fail };
}

/* ============================================================
 * LOAD SLASH COMMANDS
 * ============================================================ */

async function loadSlash() {
  const dir = path.join(__dirname, "commands");
  let ok = 0, fail = 0;

  if (!fs.existsSync(dir)) {
    Log.warn("SLASH", "Folder not found");
    return { ok, fail };
  }

  const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"));

  for (const file of files) {
    const filePath = path.join(dir, file);

    try {
      const cmd = await smartImport(filePath);

      const data = cmd?.data || cmd?.command || cmd?.builder;
      const execute = cmd?.execute || cmd?.run || cmd?.callback;

      if (!data?.name || typeof execute !== "function") {
        Log.warn("SLASH", `Invalid → ${file}`);
        fail++;
        continue;
      }

      client.slashCommands.set(data.name, { ...cmd, execute });

      Log.load("SLASH", `/${data.name}`);
      ok++;

    } catch (e) {
      Log.err("SLASH", `Crash → ${file}`);
      console.error(e);
      fail++;
    }
  }

  Log.info("SLASH", `Loaded: ${ok} | Failed: ${fail}`);
  return { ok, fail };
}

/* ============================================================
 * PREFIX HANDLER
 * ============================================================ */

const PREFIX = "nej!";

client.on("messageCreate", async msg => {
  if (msg.author.bot || !msg.content.startsWith(PREFIX)) return;

  const args = msg.content.slice(PREFIX.length).trim().split(/\s+/);
  const name = args.shift()?.toLowerCase();

  const cmd = client.prefixCommands.get(name);
  if (!cmd) return;

  try {
    await cmd.execute(client, msg, args);
  } catch (e) {
    Log.err("PREFIX", cmd.name || name);
    console.error(e);
  }
});

/* ============================================================
 * SLASH HANDLER
 * ============================================================ */

client.on("interactionCreate", async i => {
  if (!i.isChatInputCommand()) return;

  const cmd = client.slashCommands.get(i.commandName);
  if (!cmd) return;

  try {
    await cmd.execute(i, client);
  } catch (e) {
    Log.err("SLASH", i.commandName);
    console.error(e);
  }
});

/* ============================================================
 * READY
 * ============================================================ */

client.once("ready", async () => {
  Log.line();
  Log.boot("NEJUKI BOT ONLINE");
  Log.line();

  Log.ok("CLIENT", client.user.tag);
  Log.info("CLIENT", `Guilds: ${client.guilds.cache.size}`);

  client.user.setPresence({
    status: "dnd",
    activities: [{ name: "DailyVibes", type: ActivityType.Listening }],
  });

  Log.ok("CLIENT", "Presence set");

  await sendDiscordLog(
    ENV.CHANNEL_LOG,
    `🟢 **Bot Online**\nUser: ${client.user.tag}\nGuilds: ${client.guilds.cache.size}`
  );

  Log.line();
});

/* ============================================================
 * BOOT
 * ============================================================ */

(async () => {
  Log.line();
  Log.boot("SYSTEM INITIALIZING");
  Log.line();

  const p = await loadPrefix();
  const s = await loadSlash();

  await sendDiscordLog(
    ENV.CHANNEL_DEPLOY,
    `🚀 **Deploy Complete**\nPrefix: ${p.ok}/${p.ok + p.fail}\nSlash: ${s.ok}/${s.ok + s.fail}`
  );

  Log.info("BOOT", "Connecting to Discord...");
  await client.login(ENV.TOKEN);
})();

/* ============================================================
 * SAFETY
 * ============================================================ */

process.on("unhandledRejection", e => {
  Log.err("PROCESS", "Unhandled Rejection");
  console.error(e);
});

process.on("uncaughtException", e => {
  Log.err("PROCESS", "Uncaught Exception");
  console.error(e);
  process.exit(1);
});
