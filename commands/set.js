/******************************************************************************************
 * /set channel ai — SYSTEM CONFIG COMMAND
 * Discord.js v14+
 * Nejuki OPS Core Style
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
} from "discord.js";

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/* ===================================================================================== */
/* PATH & DB */
/* ===================================================================================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, "../src/database/aiChannel.json");

function ensureDB() {
  if (!fs.existsSync(DB_PATH)) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify({}, null, 2));
  }
}

function readDB() {
  ensureDB();
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (e) {
    console.error("[SET][DB] READ ERROR:", e);
    return {};
  }
}

function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    return true;
  } catch (e) {
    console.error("[SET][DB] WRITE ERROR:", e);
    return false;
  }
}

/* ===================================================================================== */
/* EMBEDS */
/* ===================================================================================== */

const ok = (title, desc) =>
  new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle(title)
    .setDescription(desc)
    .setFooter({ text: "Nejuki OPS Core • AI System" })
    .setTimestamp();

const err = msg =>
  new EmbedBuilder()
    .setColor(0xed4245)
    .setTitle("❌ System Error")
    .setDescription(msg)
    .setTimestamp();

/* ===================================================================================== */
/* SLASH DATA */
/* ===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("set")
  .setDescription("⚙️ Cấu hình hệ thống bot")

  .addSubcommand(sub =>
    sub
      .setName("ai")
      .setDescription("Cấu hình AI Chat System")

      .addStringOption(o =>
        o.setName("mode")
          .setDescription("Chế độ")
          .addChoices(
            { name: "Set Channel", value: "set" },
            { name: "View Channel", value: "view" },
            { name: "Disable AI", value: "remove" },
          )
          .setRequired(true)
      )

      .addChannelOption(o =>
        o.setName("channel")
          .setDescription("Kênh AI (chỉ dùng khi mode = set)")
          .addChannelTypes(ChannelType.GuildText)
      )
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/* ===================================================================================== */
/* EXECUTOR */
/* ===================================================================================== */

export async function execute(interaction) {
  try {
    if (!interaction.deferred && !interaction.replied) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }
  } catch {
    return;
  }

  if (!interaction.inGuild()) {
    return interaction.editReply({
      embeds: [err("Lệnh này chỉ dùng trong server.")],
    });
  }

  const mode = interaction.options.getString("mode");
  const channel = interaction.options.getChannel("channel");

  const db = readDB();
  const gid = interaction.guild.id;

  /* ================= VIEW ================= */

  if (mode === "view") {
    if (!db[gid]) {
      return interaction.editReply({
        embeds: [err("Server này chưa cấu hình AI channel.")],
      });
    }

    return interaction.editReply({
      embeds: [
        ok(
          "🤖 AI Channel",
          `Kênh hiện tại: <#${db[gid].channelId}>`
        ),
      ],
    });
  }

  /* ================= REMOVE ================= */

  if (mode === "remove") {
    if (!db[gid]) {
      return interaction.editReply({
        embeds: [err("AI system chưa được bật.")],
      });
    }

    delete db[gid];
    writeDB(db);

    return interaction.editReply({
      embeds: [ok("🛑 AI Disabled", "Hệ thống AI Chat đã được tắt.")],
    });
  }

  /* ================= SET ================= */

  if (mode === "set") {
    if (!channel) {
      return interaction.editReply({
        embeds: [err("Bạn phải chọn kênh khi dùng mode = set.")],
      });
    }

    db[gid] = {
      system: "ai",
      channelId: channel.id,
      setBy: interaction.user.id,
      setAt: Date.now(),
    };

    const saved = writeDB(db);
    if (!saved) {
      return interaction.editReply({
        embeds: [err("Không thể lưu cấu hình vào database.")],
      });
    }

    return interaction.editReply({
      embeds: [
        ok(
          "🤖 AI Channel Configured",
          `AI sẽ trả lời trong kênh: <#${channel.id}>`
        ),
      ],
    });
  }
}

export default { data, execute };
