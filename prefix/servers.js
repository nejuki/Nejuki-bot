import fs from "fs";
import path from "path";
import {
  EmbedBuilder,
  PermissionsBitField,
} from "discord.js";

/* ================= CONFIG ================= */

const PAGE_SIZE = 5;
const COLOR = 0x3498db;

/* ================= HELPERS ================= */

function formatTime(date) {
  if (!date) return "Unknown";
  const d = new Date(date);
  return `${d.toLocaleDateString("vi-VN")} ${d.toLocaleTimeString("vi-VN")}`;
}

function buildExportText(guilds) {
  let text = "";
  text += "NEJUKI BOT - SERVER LIST\n";
  text += "=======================\n\n";

  guilds.forEach((g, i) => {
    text += `${i + 1}. ${g.name}\n`;
    text += `   ID: ${g.id}\n`;
    text += `   Members: ${g.memberCount}\n`;
    text += `   Joined At: ${formatTime(g.joinedAt)}\n`;
    text += `   Owner ID: ${g.ownerId}\n\n`;
  });

  return text;
}

/* ================= COMMAND ================= */

export default {
  name: "servers",
  aliases: ["guilds", "botservers"],
  description: "📦 Xem danh sách server bot đang ở",

  async execute({ client, message, args }) {
    const guilds = [...client.guilds.cache.values()];

    if (!guilds.length) {
      return message.reply("❌ Bot hiện không ở server nào.");
    }

    /* ===== EXPORT MODE ===== */
    if (args[0] === "export") {
      const exportText = buildExportText(guilds);
      const filePath = path.join(process.cwd(), "servers_list.txt");

      fs.writeFileSync(filePath, exportText, "utf8");

      await message.reply({
        content: "📁 **Danh sách server của bot**",
        files: [filePath],
      });

      fs.unlinkSync(filePath);
      return;
    }

    /* ===== PAGINATION MODE ===== */
    let page = parseInt(args[0]) || 1;
    const totalPages = Math.ceil(guilds.length / PAGE_SIZE);

    if (page < 1) page = 1;
    if (page > totalPages) page = totalPages;

    const start = (page - 1) * PAGE_SIZE;
    const current = guilds.slice(start, start + PAGE_SIZE);

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle("📦 SERVER BOT ĐANG Ở")
      .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
      .setFooter({
        text: `Trang ${page}/${totalPages} • Tổng ${guilds.length} server`,
      })
      .setTimestamp();

    for (const guild of current) {
      let inviteText = "❌ Không có quyền";

      try {
        const me = guild.members.me;

        if (
          me &&
          me.permissions.has(PermissionsBitField.Flags.CreateInstantInvite)
        ) {
          const channel = guild.channels.cache.find(
            c => c.isTextBased() && c.viewable
          );

          if (channel) {
            const invite = await channel.createInvite({
              maxAge: 0,
              maxUses: 0,
              reason: "Servers command",
            });
            inviteText = `[🔗 Invite](${invite.url})`;
          }
        }
      } catch {
        inviteText = "⚠️ Lỗi tạo invite";
      }

      embed.addFields({
        name: `🌐 ${guild.name}`,
        value:
          `🆔 **ID:** ${guild.id}\n` +
          `👥 **Members:** ${guild.memberCount}\n` +
          `⏰ **Joined:** ${formatTime(guild.joinedAt)}\n` +
          `🔗 **Link:** ${inviteText}`,
      });
    }

    embed.setDescription(
      `📌 **Cách dùng:**\n` +
      `\`${message.content.split(" ")[0]}servers <trang>\`\n` +
      `\`${message.content.split(" ")[0]}servers export\``
    );

    await message.reply({ embeds: [embed] });
  },
};
