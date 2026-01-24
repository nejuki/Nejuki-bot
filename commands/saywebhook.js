/******************************************************************************************
 * /saywebhook — OPS WEBHOOK SENDER (ENTERPRISE)
 * Discord.js v14+
 * Nejuki OPS Core
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} from "discord.js";

/* =====================================================================================
   CONFIG
===================================================================================== */

const BRAND = {
  COLOR: 0x5865f2,
  FOOTER: "Nejuki OPS • Webhook System",
};

const LIMITS = {
  MAX_DELAY: 300,
  MAX_SPAM: 30,
  MAX_INTERVAL: 60,
  MAX_BATCH: 5,
};

/* =====================================================================================
   UTILS
===================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

function now() {
  return new Date().toISOString();
}

function log(...args) {
  console.log("[WEBHOOK]", now(), ...args);
}

function sanitizeMentions(text) {
  return text
    .replace(/@everyone/g, "@\u200beveryone")
    .replace(/@here/g, "@\u200bhere");
}

function parseHexColor(input) {
  if (!input) return BRAND.COLOR;
  if (!/^#?[0-9a-fA-F]{6}$/.test(input)) return BRAND.COLOR;
  return parseInt(input.replace("#", ""), 16);
}

function pickRandomText(raw) {
  if (!raw.includes("||")) return raw;
  const parts = raw.split("||").map(t => t.trim()).filter(Boolean);
  return parts[Math.floor(Math.random() * parts.length)] || raw;
}

async function getOrCreateWebhook(channel, name) {
  const hooks = await channel.fetchWebhooks().catch(() => null);
  if (!hooks) return null;

  return (
    hooks.find(w => w.owner?.id === channel.client.user.id) ||
    channel.createWebhook({ name })
  );
}

function buildPreviewEmbed(data) {
  const e = new EmbedBuilder()
    .setColor(data.color)
    .setTitle("👀 WEBHOOK PREVIEW")
    .setFooter({ text: BRAND.FOOTER })
    .setTimestamp()
    .addFields(
      { name: "Username", value: data.username, inline: true },
      { name: "Embed", value: data.embedMode ? "Yes" : "No", inline: true },
      { name: "Spam", value: `${data.spam}x`, inline: true },
      { name: "Delay", value: `${data.delay}s`, inline: true },
      { name: "Interval", value: `${data.interval}s`, inline: true }
    );

  if (data.avatar) e.setThumbnail(data.avatar);

  if (data.embedMode) {
    e.setDescription(data.text.slice(0, 4000));
  } else {
    e.addFields({
      name: "Content",
      value: data.text.slice(0, 1000) || "Empty",
    });
  }

  return e;
}

/* =====================================================================================
   SLASH COMMAND
===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("saywebhook")
  .setDescription("🚀 OPS Webhook Sender — enterprise toolkit")

  .addStringOption(o =>
    o.setName("text").setDescription("Nội dung (dùng || để random)").setRequired(true)
  )

  .addUserOption(o =>
    o.setName("clone_user").setDescription("Clone user")
  )

  .addStringOption(o =>
    o.setName("username").setDescription("Tên webhook")
  )

  .addStringOption(o =>
    o.setName("avatar").setDescription("Avatar webhook URL")
  )

  .addChannelOption(o =>
    o.setName("channel").setDescription("Kênh gửi")
  )

  .addBooleanOption(o =>
    o.setName("embed").setDescription("Gửi dạng embed")
  )

  .addStringOption(o =>
    o.setName("reply_to").setDescription("Reply Message ID")
  )

  .addIntegerOption(o =>
    o.setName("delay").setDescription("Delay trước khi gửi (s)")
      .setMinValue(0).setMaxValue(LIMITS.MAX_DELAY)
  )

  .addIntegerOption(o =>
    o.setName("spam").setDescription("Số lần gửi")
      .setMinValue(1).setMaxValue(LIMITS.MAX_SPAM)
  )

  .addIntegerOption(o =>
    o.setName("interval").setDescription("Khoảng cách mỗi lần (s)")
      .setMinValue(1).setMaxValue(LIMITS.MAX_INTERVAL)
  )

  .addBooleanOption(o =>
    o.setName("random_interval").setDescription("Interval ngẫu nhiên")
  )

  .addIntegerOption(o =>
    o.setName("batch").setDescription("Số tin mỗi batch")
      .setMinValue(1).setMaxValue(LIMITS.MAX_BATCH)
  )

  .addBooleanOption(o =>
    o.setName("allow_ping").setDescription("Cho phép ping everyone/here")
  )

  .addStringOption(o =>
    o.setName("color").setDescription("Màu embed HEX")
  )

  .addBooleanOption(o =>
    o.setName("preview").setDescription("Xem trước nội dung")
  )

  .addBooleanOption(o =>
    o.setName("delete_cmd").setDescription("Xóa phản hồi bot")
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageWebhooks);

/* =====================================================================================
   EXECUTE
===================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  /* ---------------- OPTIONS ---------------- */

  let rawText = interaction.options.getString("text");
  const embedMode = interaction.options.getBoolean("embed") ?? false;
  const preview = interaction.options.getBoolean("preview") ?? false;

  const channel =
    interaction.options.getChannel("channel") || interaction.channel;

  const cloneUser = interaction.options.getUser("clone_user");

  let username =
    interaction.options.getString("username") || interaction.user.username;

  let avatar =
    interaction.options.getString("avatar") ||
    interaction.user.displayAvatarURL({ size: 512 });

  if (cloneUser) {
    username = cloneUser.username;
    avatar = cloneUser.displayAvatarURL({ size: 1024 });
  }

  const replyId = interaction.options.getString("reply_to");
  const delay = interaction.options.getInteger("delay") || 0;
  const spam = interaction.options.getInteger("spam") || 1;
  const interval = interaction.options.getInteger("interval") || 1;
  const randomInterval = interaction.options.getBoolean("random_interval") ?? false;
  const batch = interaction.options.getInteger("batch") || 1;

  const allowPing = interaction.options.getBoolean("allow_ping") ?? false;
  const deleteCmd = interaction.options.getBoolean("delete_cmd") ?? false;
  const color = parseHexColor(interaction.options.getString("color"));

  /* ---------------- VALIDATION ---------------- */

  if (!channel.isTextBased()) {
    return interaction.editReply("❌ Kênh không hỗ trợ webhook.");
  }

  const isAdmin = interaction.memberPermissions.has(
    PermissionFlagsBits.Administrator
  );

  if (!allowPing || !isAdmin) {
    rawText = sanitizeMentions(rawText);
  }

  /* ---------------- PREVIEW ---------------- */

  if (preview) {
    const embed = buildPreviewEmbed({
      text: rawText,
      username,
      avatar,
      embedMode,
      spam,
      delay,
      interval,
      color,
    });

    await interaction.editReply({
      content: "👀 Preview cấu hình gửi:",
      embeds: [embed],
    });
  }

  /* ---------------- FETCH REPLY TARGET ---------------- */

  let replyMessage = null;
  if (replyId) {
    replyMessage = await channel.messages.fetch(replyId).catch(() => null);
  }

  /* ---------------- WEBHOOK ---------------- */

  let webhook;

  try {
    webhook = await getOrCreateWebhook(channel, username);
    if (!webhook) throw new Error("Webhook unavailable");

    await webhook.edit({ name: username, avatar }).catch(() => {});
  } catch (err) {
    console.error("[saywebhook][WEBHOOK]", err);
    return interaction.editReply("❌ Không thể tạo hoặc dùng webhook.");
  }

  /* ---------------- SEND QUEUE ---------------- */

  log("START", { user: interaction.user.id, spam, batch });

  if (delay > 0) await sleep(delay * 1000);

  let sent = 0;

  for (let i = 0; i < spam; i += batch) {
    const batchCount = Math.min(batch, spam - i);

    const tasks = [];

    for (let j = 0; j < batchCount; j++) {
      const text = pickRandomText(rawText);

      if (embedMode) {
        const embed = new EmbedBuilder()
          .setDescription(text)
          .setColor(color)
          .setTimestamp();

        tasks.push(
          webhook.send({
            embeds: [embed],
            ...(replyMessage && { reply: { messageReference: replyMessage.id } }),
          })
        );
      } else {
        tasks.push(
          webhook.send({
            content: text,
            ...(replyMessage && { reply: { messageReference: replyMessage.id } }),
          })
        );
      }
    }

    try {
      await Promise.all(tasks);
      sent += batchCount;
    } catch (err) {
      console.error("[saywebhook][SEND]", err);
      break;
    }

    if (i + batch < spam) {
      const wait = randomInterval
        ? Math.floor(Math.random() * interval + 1)
        : interval;

      await sleep(wait * 1000);
    }
  }

  log("DONE", { sent });

  /* ---------------- FINAL ---------------- */

  if (deleteCmd) {
    try {
      await interaction.deleteReply();
    } catch {}
  } else {
    await interaction.editReply(`✅ Đã gửi **${sent}/${spam}** tin nhắn.`);
  }
}

/* =====================================================================================
   EXPORT
===================================================================================== */

export default { data, execute };
