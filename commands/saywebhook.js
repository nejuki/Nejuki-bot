/******************************************************************************************
 * /saywebhook — CLONE USER SPEAKER (PRO)
 * Discord.js v14
 * Author style: production-ready, safe, maintainable
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} from "discord.js";

/* ========================================================================================
 * CONSTANTS
 * ====================================================================================== */

const DEFAULT_COLOR = 0x5865f2;
const MAX_DELAY = 120;

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

function sanitizeMentions(text) {
  return text
    .replace(/@everyone/g, "@\u200beveryone")
    .replace(/@here/g, "@\u200bhere");
}

function parseHexColor(input) {
  if (!input) return DEFAULT_COLOR;
  if (!/^#?[0-9a-fA-F]{6}$/.test(input)) return DEFAULT_COLOR;
  return parseInt(input.replace("#", ""), 16);
}

async function getReusableWebhook(channel, name) {
  const hooks = await channel.fetchWebhooks().catch(() => null);
  if (!hooks) return null;

  return hooks.find(w => w.owner?.id === channel.client.user.id) ||
         channel.createWebhook({ name });
}

/* ========================================================================================
 * COMMAND DATA
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("saywebhook")
  .setDescription("Gửi tin nhắn bằng webhook (clone user / custom)")

  .addStringOption(o =>
    o.setName("text").setDescription("Nội dung").setRequired(true)
  )

  .addUserOption(o =>
    o.setName("user").setDescription("Clone avatar + username của user")
  )

  .addBooleanOption(o =>
    o.setName("embed").setDescription("Gửi dạng embed")
  )

  .addChannelOption(o =>
    o.setName("channel").setDescription("Kênh gửi")
  )

  .addStringOption(o =>
    o.setName("username").setDescription("Tên hiển thị webhook")
  )

  .addStringOption(o =>
    o.setName("avatar").setDescription("Link avatar webhook")
  )

  .addStringOption(o =>
    o.setName("reply_to").setDescription("Reply theo Message ID")
  )

  .addIntegerOption(o =>
    o
      .setName("delay")
      .setDescription("Delay (giây)")
      .setMinValue(0)
      .setMaxValue(MAX_DELAY)
  )

  .addBooleanOption(o =>
    o
      .setName("allow_ping")
      .setDescription("Cho phép ping @everyone/@here (Admin)")
  )

  .addStringOption(o =>
    o.setName("color").setDescription("Màu embed HEX (vd: #ff0000)")
  )

  .addBooleanOption(o =>
    o.setName("delete_cmd").setDescription("Xóa phản hồi của bot")
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageWebhooks);

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  /* ================= GET OPTIONS ================= */

  let text = interaction.options.getString("text");
  const embedMode = interaction.options.getBoolean("embed") ?? false;

  const channel =
    interaction.options.getChannel("channel") || interaction.channel;

  const cloneUser = interaction.options.getUser("user");

  let username =
    interaction.options.getString("username") ||
    interaction.user.username;

  let avatar =
    interaction.options.getString("avatar") ||
    interaction.user.displayAvatarURL();

  if (cloneUser) {
    username = cloneUser.username;
    avatar = cloneUser.displayAvatarURL({ size: 1024 });
  }

  const replyId = interaction.options.getString("reply_to");
  const delay = interaction.options.getInteger("delay") || 0;
  const allowPing = interaction.options.getBoolean("allow_ping") ?? false;
  const color = parseHexColor(interaction.options.getString("color"));
  const deleteCmd = interaction.options.getBoolean("delete_cmd") ?? false;

  /* ================= VALIDATION ================= */

  if (!channel.isTextBased()) {
    return interaction.editReply("❌ Kênh không hỗ trợ gửi tin nhắn.");
  }

  const isAdmin = interaction.memberPermissions.has(
    PermissionFlagsBits.Administrator
  );

  if (!allowPing || !isAdmin) {
    text = sanitizeMentions(text);
  }

  if (delay > 0) await sleep(delay * 1000);

  /* ================= FETCH REPLY TARGET ================= */

  let replyMessage = null;

  if (replyId) {
    replyMessage = await channel.messages.fetch(replyId).catch(() => null);
  }

  /* ================= WEBHOOK ================= */

  let webhook;

  try {
    webhook = await getReusableWebhook(channel, username);
    if (!webhook) throw new Error("Webhook create failed");

    // update name/avatar if needed
    await webhook.edit({ name: username, avatar }).catch(() => {});
  } catch (err) {
    console.error("[saywebhook] WEBHOOK ERROR:", err);
    return interaction.editReply("❌ Không thể tạo hoặc sử dụng webhook.");
  }

  /* ================= SEND MESSAGE ================= */

  try {
    if (embedMode) {
      const embed = new EmbedBuilder()
        .setDescription(text)
        .setColor(color)
        .setTimestamp();

      await webhook.send({
        embeds: [embed],
        ...(replyMessage && { reply: { messageReference: replyMessage.id } }),
      });
    } else {
      await webhook.send({
        content: text,
        ...(replyMessage && { reply: { messageReference: replyMessage.id } }),
      });
    }
  } catch (err) {
    console.error("[saywebhook] SEND ERROR:", err);
    return interaction.editReply("❌ Gửi tin nhắn thất bại.");
  }

  /* ================= FINAL RESPONSE ================= */

  if (deleteCmd) {
    try {
      await interaction.deleteReply();
    } catch {
      // ignore
    }
  } else {
    await interaction.editReply("✅ Đã gửi thành công.");
  }
}

/* ========================================================================================
 * EXPORT
 * ====================================================================================== */

export default { data, execute };
