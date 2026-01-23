/******************************************************************************************
 * AUTO RESPONDER SYSTEM — CONTROL PANEL (ENTERPRISE)
 * Discord.js v14 — ESM
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
} from "discord.js";
import fs from "fs";

/* ========================================================================================
 * CONFIG
 * ====================================================================================== */

const DB_PATH = "./src/database/autoresponder.json";
const MAX_RULES_PER_GUILD = 300;

/* ========================================================================================
 * DB UTILS
 * ====================================================================================== */

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

/* ========================================================================================
 * COMMAND DATA
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("autoresponder")
  .setDescription("⚙️ Hệ thống auto trả lời nâng cao")

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

  /* ================= ADD ================= */
  .addSubcommand(s =>
    s.setName("add")
      .setDescription("➕ Tạo auto responder mới")

      .addStringOption(o =>
        o.setName("trigger").setDescription("Từ khóa / regex").setRequired(true)
      )

      .addStringOption(o =>
        o.setName("match")
          .setDescription("Kiểu khớp trigger")
          .addChoices(
            { name: "Exact", value: "exact" },
            { name: "Contains", value: "contains" },
            { name: "Starts With", value: "starts" },
            { name: "Ends With", value: "ends" },
            { name: "Regex", value: "regex" },
          )
          .setRequired(true)
      )

      .addStringOption(o =>
        o.setName("response")
          .setDescription("Nội dung trả lời (có thể | để random)")
          .setRequired(true)
      )

      .addBooleanOption(o =>
        o.setName("embed").setDescription("Trả lời bằng embed")
      )

      .addIntegerOption(o =>
        o.setName("cooldown").setDescription("Cooldown mỗi user (giây)")
      )

      .addIntegerOption(o =>
        o.setName("priority").setDescription("Độ ưu tiên (cao chạy trước)")
      )
  )

  /* ================= EDIT ================= */
  .addSubcommand(s =>
    s.setName("edit")
      .setDescription("✏️ Sửa response")

      .addStringOption(o =>
        o.setName("trigger").setDescription("Trigger").setRequired(true)
      )

      .addStringOption(o =>
        o.setName("response").setDescription("Response mới").setRequired(true)
      )
  )

  /* ================= REMOVE ================= */
  .addSubcommand(s =>
    s.setName("remove")
      .setDescription("🗑️ Xóa rule")

      .addStringOption(o =>
        o.setName("trigger").setDescription("Trigger").setRequired(true)
      )
  )

  /* ================= TOGGLE ================= */
  .addSubcommand(s =>
    s.setName("toggle")
      .setDescription("⏯️ Bật / tắt rule")

      .addStringOption(o =>
        o.setName("trigger").setDescription("Trigger").setRequired(true)
      )
  )

  /* ================= LIST ================= */
  .addSubcommand(s =>
    s.setName("list")
      .setDescription("📄 Danh sách rule")
  )

  /* ================= INFO ================= */
  .addSubcommand(s =>
    s.setName("info")
      .setDescription("ℹ️ Chi tiết rule")

      .addStringOption(o =>
        o.setName("trigger").setDescription("Trigger").setRequired(true)
      )
  );

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guild.id;

  const db = loadDB();
  if (!db[guildId]) db[guildId] = [];

  const rules = db[guildId];

  /* ================= ADD ================= */
  if (sub === "add") {
    if (rules.length >= MAX_RULES_PER_GUILD)
      return interaction.editReply("❌ Server đã đạt giới hạn rule.");

    const trigger = interaction.options.getString("trigger").toLowerCase();
    const match = interaction.options.getString("match");
    const response = interaction.options.getString("response");
    const embed = interaction.options.getBoolean("embed") ?? false;
    const cooldown = interaction.options.getInteger("cooldown") ?? 5;
    const priority = interaction.options.getInteger("priority") ?? 0;

    if (rules.find(r => r.trigger === trigger))
      return interaction.editReply("❌ Trigger này đã tồn tại.");

    rules.push({
      id: Date.now().toString(36),
      trigger,
      match,
      responses: response.split("|").map(x => x.trim()).filter(Boolean),
      embed,
      cooldown,
      priority,
      enabled: true,

      stats: {
        triggered: 0,
        last: null,
      },

      meta: {
        createdBy: interaction.user.id,
        createdAt: Date.now(),
      },
    });

    saveDB(db);
    return interaction.editReply("✅ Đã tạo auto responder.");
  }

  /* ================= EDIT ================= */
  if (sub === "edit") {
    const trigger = interaction.options.getString("trigger").toLowerCase();
    const response = interaction.options.getString("response");

    const r = rules.find(x => x.trigger === trigger);
    if (!r) return interaction.editReply("❌ Không tìm thấy rule.");

    r.responses = response.split("|").map(x => x.trim()).filter(Boolean);
    saveDB(db);

    return interaction.editReply("✏️ Đã cập nhật response.");
  }

  /* ================= REMOVE ================= */
  if (sub === "remove") {
    const trigger = interaction.options.getString("trigger").toLowerCase();
    const idx = rules.findIndex(x => x.trigger === trigger);
    if (idx === -1) return interaction.editReply("❌ Không tồn tại rule.");

    rules.splice(idx, 1);
    saveDB(db);

    return interaction.editReply("🗑️ Đã xóa rule.");
  }

  /* ================= TOGGLE ================= */
  if (sub === "toggle") {
    const trigger = interaction.options.getString("trigger").toLowerCase();
    const r = rules.find(x => x.trigger === trigger);
    if (!r) return interaction.editReply("❌ Không tồn tại rule.");

    r.enabled = !r.enabled;
    saveDB(db);

    return interaction.editReply(`⏯️ Rule đã ${r.enabled ? "BẬT" : "TẮT"}.`);
  }

  /* ================= LIST ================= */
  if (sub === "list") {
    if (!rules.length)
      return interaction.editReply("📭 Chưa có auto responder.");

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("📄 Auto Responders")
      .setDescription(
        rules
          .sort((a, b) => b.priority - a.priority)
          .slice(0, 25)
          .map(r =>
            `${r.enabled ? "🟢" : "🔴"} **${r.trigger}** — ${r.match} | P:${r.priority}`
          )
          .join("\n")
      );

    return interaction.editReply({ embeds: [embed] });
  }

  /* ================= INFO ================= */
  if (sub === "info") {
    const trigger = interaction.options.getString("trigger").toLowerCase();
    const r = rules.find(x => x.trigger === trigger);
    if (!r) return interaction.editReply("❌ Không tìm thấy rule.");

    const embed = new EmbedBuilder()
      .setColor(0x2f3136)
      .setTitle(`ℹ️ Auto Responder — ${r.trigger}`)
      .addFields(
        { name: "Match", value: r.match, inline: true },
        { name: "Enabled", value: r.enabled ? "Yes" : "No", inline: true },
        { name: "Priority", value: String(r.priority), inline: true },
        { name: "Cooldown", value: `${r.cooldown}s`, inline: true },
        { name: "Triggered", value: String(r.stats.triggered), inline: true },
        {
          name: "Responses",
          value: r.responses.join("\n").slice(0, 1024),
        }
      )
      .setFooter({
        text: `Created by ${r.meta.createdBy}`,
      });

    return interaction.editReply({ embeds: [embed] });
  }
}

export default { data, execute };
