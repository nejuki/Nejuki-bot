import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { REST, Routes } from "discord.js";
import "dotenv/config";

// =========================
// ENV
// =========================
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("❌ TOKEN hoặc CLIENT_ID chưa được set trong .env");
  process.exit(1);
}

// =========================
// PATH FIX (ESM)
// =========================
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMMANDS_PATH = path.join(__dirname, "commands");

// =========================
// LOAD COMMANDS
// =========================
const commands = [];

async function loadCommands() {
  if (!fs.existsSync(COMMANDS_PATH)) {
    console.error("❌ Không tìm thấy thư mục commands/");
    process.exit(1);
  }

  const files = fs
    .readdirSync(COMMANDS_PATH)
    .filter(file => file.endsWith(".js"));

  console.log(`📦 Loading ${files.length} commands...`);

  for (const file of files) {
    try {
      const filePath = path.join(COMMANDS_PATH, file);
      const command = await import(`file://${filePath}`);

      if (!command.default?.data?.toJSON) {
        console.warn(`⚠️ Skip ${file} (thiếu data SlashCommandBuilder)`);
        continue;
      }

      commands.push(command.default.data.toJSON());
      console.log(`✅ Loaded: ${file}`);
    } catch (err) {
      console.error(`❌ Failed to load ${file}`, err);
    }
  }
}

// =========================
// DEPLOY GLOBAL
// =========================
async function deployGlobalCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);

  try {
    console.log("🌍 Deploying slash commands GLOBAL...");
    await rest.put(
      Routes.applicationCommands(CLIENT_ID),
      { body: commands }
    );
    console.log(`🎉 SUCCESS! ${commands.length} global commands deployed.`);
  } catch (err) {
    console.error("❌ Deploy failed:", err);
  }
}

// =========================
// RUN
// =========================
(async () => {
  console.log("=================================");
  console.log("🚀 Slash Command Global Deployer");
  console.log("=================================");

  await loadCommands();
  await deployGlobalCommands();
})();
