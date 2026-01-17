import { EmbedBuilder } from "discord.js";

/* ============================================================
 * UTILS
 * ============================================================ */

function bar(value, max, size = 10) {
  const filled = Math.round((value / max) * size);
  return "🟩".repeat(filled) + "⬜".repeat(size - filled);
}

function yesno(v) {
  return v ? "Có" : "Không";
}

function format(num) {
  return new Intl.NumberFormat("vi-VN").format(num);
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "serverinfo",
  aliases: ["server", "svinfo"],
  description: "Xem thông tin nâng cao của server",

  async execute(message) {
    const guild = message.guild;
    if (!guild) return;

    await guild.members.fetch().catch(() => {});

    const owner = await guild.fetchOwner();

    /* ---------- MEMBERS ---------- */

    const total = guild.memberCount;
    const bots = guild.members.cache.filter(m => m.user.bot).size;
    const humans = total - bots;

    const online = guild.members.cache.filter(
      m => m.presence && m.presence.status !== "offline"
    ).size;

    /* ---------- CHANNELS ---------- */

    const text = guild.channels.cache.filter(c => c.type === 0).size;
    const voice = guild.channels.cache.filter(c => c.type === 2).size;
    const category = guild.channels.cache.filter(c => c.type === 4).size;

    /* ---------- ROLES ---------- */

    const roles = guild.roles.cache.size - 1; // trừ @everyone
    const topRole = guild.roles.highest;

    /* ---------- BOOST ---------- */

    const boostLevel = guild.premiumTier;
    const boostCount = guild.premiumSubscriptionCount || 0;

    /* ---------- SECURITY ---------- */

    const verifyMap = {
      0: "Không",
      1: "Email",
      2: "Email + 5 phút",
      3: "Email + 10 phút",
      4: "SĐT bắt buộc"
    };

    /* ---------- FEATURES ---------- */

    const features = guild.features.length
      ? guild.features.map(f => `\`${f}\``).slice(0, 6).join(", ")
      : "Không có";

    /* ---------- TIME ---------- */

    const created = `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`;

    /* ---------- EMBED ---------- */

    const embed = new EmbedBuilder()
      .setColor(0xF1C40F)
      .setTitle(`🏰 SERVER INFO — ${guild.name}`)
      .setThumbnail(guild.iconURL({ size: 1024 }))
      .setImage(guild.bannerURL({ size: 1024 }) || null)

      .addFields(
        {
          name: "👑 Chủ server",
          value: `${owner.user.tag}\n\`${owner.id}\``,
          inline: true
        },
        {
          name: "🆔 Server ID",
          value: `\`${guild.id}\``,
          inline: true
        },
        {
          name: "📅 Ngày tạo",
          value: created,
          inline: false
        },

        {
          name: "👥 Thành viên",
          value:
            `Tổng: **${format(total)}**\n` +
            `Người: **${format(humans)}**\n` +
            `Bot: **${format(bots)}**\n` +
            `Online: **${format(online)}**\n` +
            `${bar(online, total)}`,
          inline: true
        },
        {
          name: "💬 Kênh",
          value:
            `Text: **${text}**\n` +
            `Voice: **${voice}**\n` +
            `Category: **${category}**`,
          inline: true
        },
        {
          name: "🎭 Roles",
          value:
            `Tổng: **${roles}**\n` +
            `Cao nhất: ${topRole}`,
          inline: true
        },

        {
          name: "🚀 Boost",
          value:
            `Level: **${boostLevel}**\n` +
            `Boost: **${boostCount}**`,
          inline: true
        },
        {
          name: "🔐 Bảo mật",
          value:
            `Verify: **${verifyMap[guild.verificationLevel]}**\n` +
            `2FA mod: **${yesno(guild.mfaLevel === 1)}**`,
          inline: true
        },
        {
          name: "⚙️ System",
          value:
            `System Channel: ${guild.systemChannel || "Không có"}\n` +
            `Rules: ${guild.rulesChannel || "Không có"}`,
          inline: true
        },

        {
          name: "✨ Features",
          value: features,
          inline: false
        }
      )

      .setFooter({
        text: `Nejuki • Server Analytics`,
        iconURL: message.client.user.displayAvatarURL()
      })
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};
