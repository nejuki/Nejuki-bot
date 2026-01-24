/******************************************************************************************
 * NEJUKI BOT — OPS CORE
 * Command: ping
 * Description: Check bot & API latency with system-style embed
 * Type: Prefix Command
 ******************************************************************************************/

import { EmbedBuilder, PermissionsBitField } from "discord.js";

/* ===================================================================================== */
/* CONFIG */
/* ===================================================================================== */

const CONFIG = {
  COLOR: 0xf1c40f, // Brand Yellow
  FOOTER: "Nejuki OPS Core • Network Monitor",
  LOADING_TEXT: "⏱️ Đang kiểm tra độ trễ hệ thống...",
};

/* ===================================================================================== */
/* UTILS */
/* ===================================================================================== */

/**
 * Calculate latency values
 */
function calculateLatency(messageTimestamp, sentTimestamp, apiPing) {
  const messagePing = Math.max(sentTimestamp - messageTimestamp, 0);
  const apiLatency = Math.max(Math.round(apiPing), 0);
  const average = Math.round((messagePing + apiLatency) / 2);

  return { messagePing, apiLatency, average };
}

/**
 * Create latency embed
 */
function buildLatencyEmbed(client, latency) {
  const status =
    latency.average < 100
      ? "🟢 Excellent"
      : latency.average < 200
      ? "🟡 Stable"
      : latency.average < 350
      ? "🟠 Slow"
      : "🔴 Critical";

  return new EmbedBuilder()
    .setColor(CONFIG.COLOR)
    .setAuthor({
      name: "Nejuki System Status",
      iconURL: client.user.displayAvatarURL(),
    })
    .setTitle("📡 Network Latency Report")
    .setDescription("Báo cáo độ trễ thời gian thực của hệ thống bot.")
    .addFields(
      {
        name: "💬 Message Latency",
        value: `\`${latency.messagePing} ms\``,
        inline: true,
      },
      {
        name: "🌐 API Latency",
        value: `\`${latency.apiLatency} ms\``,
        inline: true,
      },
      {
        name: "📊 Average",
        value: `\`${latency.average} ms\``,
        inline: true,
      },
      {
        name: "📡 Network Status",
        value: status,
        inline: false,
      }
    )
    .setFooter({ text: CONFIG.FOOTER })
    .setTimestamp();
}

/**
 * Check if bot can send embeds
 */
function canSendEmbed(channel) {
  const perms = channel.permissionsFor(channel.client.user);
  if (!perms) return false;
  return perms.has(PermissionsBitField.Flags.EmbedLinks);
}

/* ===================================================================================== */
/* COMMAND */
/* ===================================================================================== */

export default {
  name: "ping",
  aliases: ["latency", "delay", "net"],

  description: "Kiểm tra độ trễ kết nối của bot",

  cooldown: 5, // nếu sau này bạn có hệ thống cooldown

  async execute(client, message) {
    const LOG_TAG = "[PING]";

    try {
      /* ---------------------------- SEND LOADING MESSAGE ---------------------------- */

      const checkingMsg = await message.channel.send(CONFIG.LOADING_TEXT);

      /* ---------------------------- CALCULATE LATENCY ---------------------------- */

      const latency = calculateLatency(
        message.createdTimestamp,
        checkingMsg.createdTimestamp,
        client.ws.ping
      );

      /* ---------------------------- BUILD RESPONSE ---------------------------- */

      if (!canSendEmbed(message.channel)) {
        return checkingMsg.edit(
          `📡 Latency Report\n` +
            `• Message: ${latency.messagePing} ms\n` +
            `• API: ${latency.apiLatency} ms\n` +
            `• Average: ${latency.average} ms`
        );
      }

      const embed = buildLatencyEmbed(client, latency);

      /* ---------------------------- EDIT FINAL MESSAGE ---------------------------- */

      await checkingMsg.edit({
        content: null,
        embeds: [embed],
      });

    } catch (error) {
      console.error(`${LOG_TAG} Command failed:`, error);

      try {
        await message.reply(
          "❌ Không thể kiểm tra độ trễ hệ thống lúc này. Vui lòng thử lại sau."
        );
      } catch {
        // ignore if cannot reply
      }
    }
  },
};
