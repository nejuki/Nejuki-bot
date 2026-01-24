/******************************************************************************************
 * NEJUKI BOT — CLEAR GUILD SLASH COMMANDS
 ******************************************************************************************/

import { REST, Routes } from "discord.js";
import "dotenv/config";

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.TEST_GUILD_ID;

if (!TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error("❌ Missing env config");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(TOKEN);

(async () => {
  try {
    console.log("🧹 Clearing guild slash commands...");

    await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: [] }
    );

    console.log("✅ Guild slash commands cleared.");
  } catch (err) {
    console.error("❌ Clear failed:", err);
  }
})();
