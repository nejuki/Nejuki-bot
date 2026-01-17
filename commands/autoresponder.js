import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} from "discord.js";

import {
  getDB,
  saveDB,
  reloadDB,
} from "../events/autoresponder.js";

/* =====================================================
   CONST
===================================================== */

const GLOBAL_COOLDOWN = 2; // seconds

/* =====================================================
   UTILS
===================================================== */

function ensureGuild(db, gid) {
  if (!db.guilds[gid]) {
    db.guilds[gid] = {
      enabled: true,
      lastTrigger: 0,
      rules: [],
    };
  }
  return db.guilds[gid];
}

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function hasPerm(interaction) {
  if (interaction.memberPermissions.has(PermissionFlagsBits.Administrator))
    return true;
  if (interaction.guild.ownerId === interaction.user.id) return true;
  return false;
}

/* =====================================================
   COMMAND
===================================================== */

export default {
  data: new SlashCommandBuilder()
    .setName("autoresponder")
    .setDescription("🤖 OPS AutoResponder Control Panel")

    /* ---------------- ADD ---------------- */

    .addSubcommand(s =>
      s.setName("add")
        .setDescription("➕ Create new auto-response rule")

        .addStringOption(o =>
          o.setName("type")
            .setDescription("Trigger match type")
            .setRequired(true)
            .addChoices(
              { name: "equals", value: "equals" },
              { name: "contains", value: "contains" },
              { name: "starts", value: "starts" },
              { name: "ends", value: "ends" },
              { name: "regex", value: "regex" },
            ))

        .addStringOption(o =>
          o.setName("keyword")
            .setDescription("Trigger keyword or pattern")
            .setRequired(true))

        .addStringOption(o =>
          o.setName("reply")
            .setDescription("Reply text | use || for random replies")
            .setRequired(true))

        .addIntegerOption(o =>
          o.setName("cooldown")
            .setDescription("Cooldown per rule (seconds)")
            .setMinValue(0))

        .addChannelOption(o =>
          o.setName("channel")
            .setDescription("Only trigger in this channel"))

        .addRoleOption(o =>
          o.setName("role")
            .setDescription("Only trigger for users with this role"))

        .addBooleanOption(o =>
          o.setName("enabled")
            .setDescription("Enable rule immediately (default true)"))
    )

    /* ---------------- REMOVE ---------------- */

    .addSubcommand(s =>
      s.setName("remove")
        .setDescription("🗑 Delete rule by ID")
        .addStringOption(o =>
          o.setName("id")
            .setDescription("Rule ID")
            .setRequired(true))
    )

    /* ---------------- TOGGLE ---------------- */

    .addSubcommand(s =>
      s.setName("toggle")
        .setDescription("⚡ Enable/Disable entire autoresponder system")
    )

    /* ---------------- RULE TOGGLE ---------------- */

    .addSubcommand(s =>
      s.setName("rule")
        .setDescription("🔧 Enable/Disable a rule")
        .addStringOption(o =>
          o.setName("id")
            .setDescription("Rule ID")
            .setRequired(true))
    )

    /* ---------------- LIST ---------------- */

    .addSubcommand(s =>
      s.setName("list")
        .setDescription("📜 View all rules")
    )

    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  /* ================================================= */

  async execute(interaction, client) {
    if (!hasPerm(interaction)) {
      return interaction.reply({
        content: "⛔ Bạn không có quyền dùng OPS Panel này.",
        ephemeral: true,
      });
    }

    const sub = interaction.options.getSubcommand();
    const gid = interaction.guild.id;

    reloadDB();
    const db = getDB();
    const guild = ensureGuild(db, gid);

    /* ================= ADD ================= */

    if (sub === "add") {
      const type = interaction.options.getString("type");
      const keyword = interaction.options.getString("keyword").toLowerCase();
      const replyRaw = interaction.options.getString("reply");
      const cooldown = interaction.options.getInteger("cooldown") ?? 5;
      const channel = interaction.options.getChannel("channel");
      const role = interaction.options.getRole("role");
      const enabled = interaction.options.getBoolean("enabled") ?? true;

      const replies = replyRaw.includes("||")
        ? replyRaw.split("||").map(x => x.trim()).filter(Boolean)
        : replyRaw.trim();

      const rule = {
        id: genId(),
        enabled,
        type,
        keyword,
        reply: replies,
        cooldown,
        lastTrigger: 0,
        channel: channel?.id || null,
        role: role?.id || null,
        createdAt: Date.now(),
      };

      guild.rules.push(rule);
      saveDB();

      const emb = new EmbedBuilder()
        .setColor("Green")
        .setTitle("✅ AutoResponder Rule Created")
        .addFields(
          { name: "ID", value: `\`${rule.id}\``, inline: true },
          { name: "Type", value: rule.type, inline: true },
          { name: "Keyword", value: `\`${rule.keyword}\`` },
          {
            name: "Replies",
            value: Array.isArray(rule.reply)
              ? rule.reply.map(r => `• ${r}`).join("\n")
              : rule.reply,
          },
          { name: "Cooldown", value: `${rule.cooldown}s`, inline: true },
          { name: "Channel", value: channel ? `<#${channel.id}>` : "Any", inline: true },
          { name: "Role", value: role ? `<@&${role.id}>` : "Any", inline: true },
          { name: "Status", value: enabled ? "🟢 Enabled" : "🔴 Disabled", inline: true },
        );

      return interaction.reply({ embeds: [emb], ephemeral: true });
    }

    /* ================= REMOVE ================= */

    if (sub === "remove") {
      const id = interaction.options.getString("id");
      const before = guild.rules.length;

      guild.rules = guild.rules.filter(r => r.id !== id);

      if (before === guild.rules.length) {
        return interaction.reply({
          content: "❌ Không tìm thấy rule với ID này.",
          ephemeral: true,
        });
      }

      saveDB();
      return interaction.reply({
        content: `🗑 Đã xóa rule \`${id}\``,
        ephemeral: true,
      });
    }

    /* ================= SYSTEM TOGGLE ================= */

    if (sub === "toggle") {
      guild.enabled = !guild.enabled;
      saveDB();

      return interaction.reply({
        content: guild.enabled
          ? "🟢 AutoResponder System: **ENABLED**"
          : "🔴 AutoResponder System: **DISABLED**",
        ephemeral: true,
      });
    }

    /* ================= RULE TOGGLE ================= */

    if (sub === "rule") {
      const id = interaction.options.getString("id");
      const rule = guild.rules.find(r => r.id === id);

      if (!rule) {
        return interaction.reply({
          content: "❌ Không tìm thấy rule.",
          ephemeral: true,
        });
      }

      rule.enabled = !rule.enabled;
      saveDB();

      return interaction.reply({
        content: rule.enabled
          ? `🟢 Rule \`${id}\` đã bật`
          : `🔴 Rule \`${id}\` đã tắt`,
        ephemeral: true,
      });
    }

    /* ================= LIST ================= */

    if (sub === "list") {
      if (!guild.rules.length) {
        return interaction.reply({
          content: "📭 Server chưa có auto response rule nào.",
          ephemeral: true,
        });
      }

      const chunks = [];
      let buf = "";

      for (const r of guild.rules) {
        const line =
          `${r.enabled ? "🟢" : "🔴"} \`${r.id}\` | **${r.type}** | ` +
          `\`${r.keyword}\` | ⏱ ${r.cooldown}s\n`;

        if (buf.length + line.length > 3800) {
          chunks.push(buf);
          buf = "";
        }
        buf += line;
      }
      if (buf) chunks.push(buf);

      const emb = new EmbedBuilder()
        .setColor("Blurple")
        .setTitle("📡 AutoResponder Rules")
        .setDescription(chunks[0])
        .setFooter({ text: `Total: ${guild.rules.length}` });

      return interaction.reply({ embeds: [emb], ephemeral: true });
    }
  },
};
