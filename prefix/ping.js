import { EmbedBuilder } from "discord.js";

/* ============================================================
 * NEJUKI SYSTEM — PING COMMAND
 * ============================================================ */

const EMBED_COLOR = 0xf1c40f; // vàng cố định (brand color)

export default {
  name: "ping",
  aliases: ["latency", "delay"],

  async execute(client, message) {
    try {
      const checking = await message.channel.send("⏱️ Đang kiểm tra độ trễ...");

      const messagePing = checking.createdTimestamp - message.createdTimestamp;
      const apiPing = Math.round(client.ws.ping);
      const averagePing = Math.round((messagePing + apiPing) / 2);

      const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setAuthor({
          name: "Nejuki System Status",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTitle("📡 Connection Latency")
        .addFields(
          { name: "Message Latency", value: `\`${messagePing} ms\``, inline: true },
          { name: "API Latency", value: `\`${apiPing} ms\``, inline: true },
          { name: "Average", value: `\`${averagePing} ms\``, inline: true }
        )
        .setFooter({
          text: "Nejuki • Network Monitor",
        })
        .setTimestamp();

      await checking.edit({ content: null, embeds: [embed] });

    } catch (error) {
      console.error("[PING COMMAND ERROR]", error);
      try {
        await message.reply("❌ Không thể kiểm tra độ trễ hệ thống lúc này.");
      } catch {}
    }
  },
};
