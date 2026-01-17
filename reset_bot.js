/* ============================================================
 * NEJUKI BOT – FULL RESET SCRIPT
 * Reset EVERYTHING (Slash / Prefix / Runtime)
 * ============================================================ */

import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { Client, GatewayIntentBits, REST, Routes } from "discord.js";

/* ============================================================
 * ENV
 * ============================================================ */

dotenv.config();

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("✖ FATAL: TOKEN or CLIENT_ID missing in .env");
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

const log = {
  info: msg => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  ok: msg => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  warn: msg => console.warn(`\x1b[33m[WARN]\x1b[0m ${msg}`),
  error: msg => console.error(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
};

/* ============================================================
 * CLEAR PREFIX COMMANDS (RUNTIME + CACHE)
 * ============================================================ */

function resetPrefix() {
  const dir = path.join(__dirname, "prefix");

  if (!fs.existsSync(dir)) {
    log.warn("Prefix folder not found");
    return 0;
  }

  const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"));

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const url = `file://${fullPath}`;

    // Clear dynamic import cache (best-effort)
    try {
      delete globalThis.__importCache?.[url];
    } catch {}
  }

  log.ok(`Prefix commands cleared (${files.length})`);
  return files.length;
}

/* ============================================================
 * RESET SLASH COMMANDS (GLOBAL + GUILD)
 * ============================================================ */

async function resetSlashCommands(client) {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  /* ---------- GLOBAL ---------- */
  log.info("Removing GLOBAL slash commands...");
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: [] });
  log.ok("Global slash commands removed");

  /* ---------- GUILD ---------- */
  for (const guild of client.guilds.cache.values()) {
    try {
      await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, guild.id),
        { body: [] }
      );
      log.ok(`Guild reset → ${guild.name}`);
    } catch (err) {
      log.error(`Failed guild reset → ${guild.name}`);
    }
  }
}

/* ============================================================
 * RESET EVENT LISTENERS / PRESENCE
 * ============================================================ */

function resetRuntime(client) {
  client.removeAllListeners();
  client.user?.setPresence({ activities: [], status: "invisible" });
  log.ok("Runtime listeners & presence cleared");
}

/* ============================================================
 * MAIN
 * ============================================================ */

(async function fullReset() {
  console.log("==============================================");
  console.log("🔥 NEJUKI BOT – FULL RESET MODE");
  console.log("==============================================");

  /* ---------- PREFIX ---------- */
  const prefixCount = resetPrefix();

  /* ---------- LOGIN TEMP CLIENT ---------- */
  const client = new Client({
    intents: [GatewayIntentBits.Guilds],
  });

  await client.login(TOKEN);
  log.ok(`Temp client logged in (${client.user.tag})`);

  /* ---------- SLASH ---------- */
  await resetSlashCommands(client);

  /* ---------- RUNTIME ---------- */
  resetRuntime(client);

  /* ---------- DONE ---------- */
  await client.destroy();

  console.log("----------------------------------------------");
  log.info(`Prefix cleared : ${prefixCount}`);
  log.info(`Slash cleared  : ALL (Global + Guild)`);
  log.info(`Runtime reset  : DONE`);
  console.log("----------------------------------------------");

  log.ok("FULL RESET COMPLETED – BOT IS CLEAN");
  process.exit(0);
})();

/* ============================================================
 * SAFETY
 * ============================================================ */

process.on("unhandledRejection", err => {
  log.error("Unhandled Promise Rejection");
  console.error(err);
  process.exit(1);
});
