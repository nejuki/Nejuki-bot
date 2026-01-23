/******************************************************************************************
 * READY EVENT — AUTO SYSTEM BOOTSTRAP
 * Nejuki Bot | Discord.js v14
 * Plug & Play systems loader
 ******************************************************************************************/

import { Events } from "discord.js";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

/* ================= CONFIG ================= */

const SYSTEMS_DIR = path.resolve("systems");
const DB_DIR = path.resolve("database");
const AUTOSAVE_INTERVAL = 60_000; // 60s

/* ================= UTIL ================= */

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function loadJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
      return fallback;
    }
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`[DB] Failed to load ${file}`, e);
    return fallback;
  }
}

function saveJSON(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error(`[DB] Failed to save ${file}`, e);
  }
}

/* ================= SYSTEM SCAN ================= */

async function loadSystems(client) {
  ensureDir(SYSTEMS_DIR);
  ensureDir(DB_DIR);

  const files = fs
    .readdirSync(SYSTEMS_DIR)
    .filter(f => f.endsWith(".js"));

  client.systems = new Map();
  client._autosaveTasks = [];

  console.log(`🔍 Scanning systems: ${files.length}`);

  for (const file of files) {
    const full = path.join(SYSTEMS_DIR, file);

    try {
      const mod = await import(pathToFileURL(full) + `?v=${Date.now()}`);
      const system = mod.default;

      if (!system?.name || typeof system.init !== "function") {
        console.warn(`⚠ Invalid system: ${file}`);
        continue;
      }

      client.systems.set(system.name, system);

      /* ===== INIT ===== */
      await system.init(client);

      /* ===== RESTORE ===== */
      if (typeof system.restore === "function") {
        const dbFile = path.join(DB_DIR, `${system.name}.json`);
        const data = loadJSON(dbFile, system.fallback ?? {});
        await system.restore(client, data);
      }

      /* ===== AUTOSAVE ===== */
      if (typeof system.save === "function") {
        const dbFile = path.join(DB_DIR, `${system.name}.json`);

        const task = () => {
          try {
            const data = system.save(client);
            if (data !== undefined) saveJSON(dbFile, data);
          } catch (e) {
            console.error(`[AUTOSAVE] ${system.name}`, e);
          }
        };

        client._autosaveTasks.push(task);
      }

      console.log(`✅ System loaded: ${system.name}`);
    } catch (e) {
      console.error(`❌ Failed to load system ${file}`, e);
    }
  }
}

/* ================= AUTOSAVE LOOP ================= */

function startAutosave(client) {
  if (!client._autosaveTasks?.length) return;

  setInterval(() => {
    for (const task of client._autosaveTasks) task();
  }, AUTOSAVE_INTERVAL);

  console.log("💾 Autosave scheduler online");
}

/* ================= READY EVENT ================= */

export default {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`✅ Logged in as ${client.user.tag}`);
    console.log("🚀 Booting systems...");

    await loadSystems(client);
    startAutosave(client);

    client.user.setPresence({
      activities: [{ name: "/help | Nejuki", type: 0 }],
      status: "online"
    });

    console.log("🟢 All systems online");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  }
};
