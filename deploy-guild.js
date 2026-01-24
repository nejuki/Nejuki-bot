/******************************************************************************************
 * NEJUKI BOT — GUILD SLASH COMMAND DEPLOYER (TEST MODE)
 ******************************************************************************************/

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { REST, Routes } from "discord.js";
import "dotenv/config";

/* ===================================================================================== */
/* ENV */
/* ===================================================================================== */

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.TEST_GUILD_ID; // server test

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("❌ Missing TOKEN / CLIENT_ID / TEST_GUILD_ID in .env");
  process.exit(1);
}

/* ===================================================================================== */
/* PATH */
/* ===================================================================================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMMANDS_PATH = path.join(__dirname, "commands");

/* ===================================================================================== */
/* LOAD COMMANDS */
/* ===================================================================================== */

async function loadCommands() {
  const commands = [];

  const files = fs.readdirSync(COMMANDS_PATH).filter(f => f.endsWith(".js"));

  for (const file of files) {
    const filePath = path.join(COMMANDS_PATH, file);
    const cmd = await import(`file://${filePath}`);

    if (!cmd.data) {
      console.warn(`⚠ Skip ${file} (no data export)`);
      continue;
    }

    commands.push(cmd.data.toJSON());
  }

  return commands;
}

/* ===================================================================================== */
/* DEPLOY */
/* ===================================================================================== */

const rest = new REST({ version: "10" }).setToken(TOKEN);

(async () => {
  try {
    console.log("🔧 Loading slash commands...");
    const commands = await loadCommands();

    console.log(`🚀 Deploying ${commands.length} commands to TEST GUILD...`);

    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );

    console.log("✅ Guild slash commands deployed successfully.");
  } catch (err) {
    console.error("❌ Deploy failed:", err);
  }
})();
