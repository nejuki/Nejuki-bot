/******************************************************************************************
 * /saywebhook — CLONE USER SPEAKER
 * Discord.js v14
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} from "discord.js";

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

const sanitize = text =>
  text
    .replace(/@everyone/g, "@\u200beveryone")
    .replace(/@here/g, "@\u200bhere");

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
    o
      .setName("user")
      .setDescription("Clone avatar + username của user")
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
      .setMaxValue(120)
  )

  .addBooleanOption(o =>
    o
      .setName("allow_ping")
      .setDescription("Cho phép ping @everyone/@here (Admin)")
  )

  .addStringOption(o =>
    o
      .setName("color")
      .setDescription("Màu embed HEX (vd: #ff0000)")
  )

  .addBooleanOption(o =>
    o.setName("delete_cmd").setDescription("Xóa lệnh slash")
  )

  .setDefaultMemberPermissions(
    PermissionFlagsBits.ManageWebhooks
  );

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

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
  const allowPing =
    interaction.options.getBoolean("allow_ping") ?? false;

  const colorInput = interaction.options.getString("color");
  const del = interaction.options.getBoolean("delete_cmd") ?? false;

  /* ================= PERMISSION ================= */

  const isAdmin = interaction.memberPermissions.has(
    PermissionFlagsBits.Administrator
  );

  if (!allowPing || !isAdmin) text = sanitize(text);

  if (!channel.isTextBased()) {
    return interaction.editReply("❌ Kênh không hợp lệ.");
  }

  if (delay > 0) await sleep(delay * 1000);

  /* ================= WEBHOOK ================= */

  let webhook;

  try {
    webhook = await channel.createWebhook({
      name: username,
      avatar
    });
  } catch (err) {
    console.error("WEBHOOK CREATE ERROR", err);
    return interaction.editReply("❌ Không thể tạo webhook.");
  }

  /* ================= SEND ================= */

  try {
    let replyMsg = null;
    if (replyId) {
      replyMsg = await channel.messages.fetch(replyId).catch(() => null);
    }

    if (embedMode) {
      const embed = new EmbedBuilder()
        .setDescription(text)
        .setColor(
          colorInput?.startsWith("#")
            ? parseInt(colorInput.replace("#", ""), 16)
            : 0x5865f2
        )
        .setTimestamp();

      await webhook.send({
        embeds: [embed],
        ...(replyMsg && { reply: { messageReference: replyMsg.id } })
      });
    } else {
      await webhook.send({
        content: text,
        ...(replyMsg && { reply: { messageReference: replyMsg.id } })
      });
    }
  } catch (err) {
    console.error("WEBHOOK SEND ERROR", err);
    await webhook.delete().catch(() => {});
    return interaction.editReply("❌ Gửi thất bại.");
  }

  /* ================= CLEAN ================= */

  await webhook.delete().catch(() => {});

  if (del) {
    try {
      await interaction.deleteReply();
    } catch {
      await interaction.editReply("✅ Đã gửi.");
    }
  } else {
    await interaction.editReply("✅ Đã gửi thành công.");
  }
}

export default { data, execute };
