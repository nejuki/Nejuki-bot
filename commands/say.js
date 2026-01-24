/******************************************************************************************
 * /say — OPS CORE ENTERPRISE ANNOUNCEMENT SYSTEM
 * Discord.js v14+
 * Author: Nejuki OPS Core
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} from "discord.js";

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/* ===================================================================================== */
/* PATHS & CONFIG */
/* ===================================================================================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOG_PATH = path.resolve(__dirname, "../database/sayLogs.json");

const CONFIG = {
  DEFAULT_COLOR: 0x5865f2,
  MAX_SPAM: 15,
  MAX_DELAY: 300,
  MAX_INTERVAL: 120,
  MAX_DELETE: 3600,
  MAX_TEXT: 3500,
};

/* ===================================================================================== */
/* INIT FILES */
/* ===================================================================================== */

function ensureLogFile() {
  if (!fs.existsSync(LOG_PATH)) {
    fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
    fs.writeFileSync(LOG_PATH, JSON.stringify([], null, 2));
  }
}

function writeLog(entry) {
  try {
    ensureLogFile();
    const data = JSON.parse(fs.readFileSync(LOG_PATH, "utf8"));
    data.push(entry);
    fs.writeFileSync(LOG_PATH, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error("[SAY][LOG ERROR]", err);
  }
}

/* ===================================================================================== */
/* UTILS */
/* ===================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

function parseHexColor(input) {
  if (!input) return CONFIG.DEFAULT_COLOR;
  if (!/^#?[0-9a-fA-F]{6}$/.test(input)) return CONFIG.DEFAULT_COLOR;
  return parseInt(input.replace("#", ""), 16);
}

function sanitizeMentions(text) {
  if (!text) return text;
  return text
    .replace(/@everyone/g, "@\u200beveryone")
    .replace(/@here/g, "@\u200bhere");
}

function buildMentionText({ everyone, here, user, role }) {
  const arr = [];
  if (everyone) arr.push("@everyone");
  if (here) arr.push("@here");
  if (user) arr.push(`<@${user.id}>`);
  if (role) arr.push(`<@&${role.id}>`);
  return arr.join(" ");
}

function chunkDelete(messages, delay = 1200) {
  return (async () => {
    for (const m of messages) {
      try { await m.delete(); } catch {}
      await sleep(delay);
    }
  })();
}

/* ===================================================================================== */
/* COMMAND DATA */
/* ===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("say")
  .setDescription("📢 OPS Core Announcement System (Enterprise)")

  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

  .addStringOption(o =>
    o.setName("message").setDescription("Nội dung gửi").setRequired(true)
  )

  .addBooleanOption(o =>
    o.setName("embed").setDescription("Gửi dưới dạng embed")
  )

  .addStringOption(o => o.setName("title").setDescription("Tiêu đề embed"))
  .addStringOption(o => o.setName("author").setDescription("Author embed"))
  .addStringOption(o => o.setName("footer").setDescription("Footer embed"))
  .addStringOption(o => o.setName("color").setDescription("Màu HEX"))
  .addStringOption(o => o.setName("image").setDescription("Link ảnh embed"))
  .addStringOption(o => o.setName("thumbnail").setDescription("Thumbnail embed"))

  .addChannelOption(o =>
    o.setName("channel")
      .setDescription("Kênh gửi")
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
  )

  .addBooleanOption(o => o.setName("everyone").setDescription("Mention @everyone"))
  .addBooleanOption(o => o.setName("here").setDescription("Mention @here"))
  .addUserOption(o => o.setName("mention_user").setDescription("Mention user"))
  .addRoleOption(o => o.setName("mention_role").setDescription("Mention role"))

  .addIntegerOption(o =>
    o.setName("delay")
      .setDescription("Delay trước khi gửi (giây)")
      .setMinValue(0).setMaxValue(CONFIG.MAX_DELAY)
  )

  .addIntegerOption(o =>
    o.setName("spam")
      .setDescription("Số lần gửi")
      .setMinValue(1).setMaxValue(CONFIG.MAX_SPAM)
  )

  .addIntegerOption(o =>
    o.setName("interval")
      .setDescription("Khoảng cách mỗi lần gửi (giây)")
      .setMinValue(1).setMaxValue(CONFIG.MAX_INTERVAL)
  )

  .addBooleanOption(o =>
    o.setName("random_interval")
      .setDescription("Random interval mỗi lần gửi")
  )

  .addIntegerOption(o =>
    o.setName("delete_after")
      .setDescription("Xoá sau X giây")
      .setMinValue(5).setMaxValue(CONFIG.MAX_DELETE)
  )

  .addBooleanOption(o => o.setName("pin").setDescription("Pin message"))
  .addBooleanOption(o => o.setName("crosspost").setDescription("Crosspost nếu là News"))
  .addStringOption(o => o.setName("react").setDescription("React emoji (🔥,❤️,...)"));

/* ===================================================================================== */
/* EXECUTE */
/* ===================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  /* ================= OPTIONS ================= */

  let text = interaction.options.getString("message").slice(0, CONFIG.MAX_TEXT);
  const useEmbed = interaction.options.getBoolean("embed") ?? false;

  const title = interaction.options.getString("title");
  const author = interaction.options.getString("author");
  const footer = interaction.options.getString("footer");
  const colorInput = interaction.options.getString("color");
  const image = interaction.options.getString("image");
  const thumbnail = interaction.options.getString("thumbnail");

  const channel = interaction.options.getChannel("channel") || interaction.channel;

  const mentionEveryone = interaction.options.getBoolean("everyone") ?? false;
  const mentionHere = interaction.options.getBoolean("here") ?? false;
  const mentionUser = interaction.options.getUser("mention_user");
  const mentionRole = interaction.options.getRole("mention_role");

  const delay = interaction.options.getInteger("delay") || 0;
  const spam = interaction.options.getInteger("spam") || 1;
  const interval = interaction.options.getInteger("interval") || 2;
  const randomInterval = interaction.options.getBoolean("random_interval") ?? false;

  const deleteAfter = interaction.options.getInteger("delete_after");
  const pin = interaction.options.getBoolean("pin") ?? false;
  const crosspost = interaction.options.getBoolean("crosspost") ?? false;
  const react = interaction.options.getString("react");

  /* ================= PERMISSION CHECK ================= */

  if (!channel.isTextBased()) {
    return interaction.editReply("❌ Kênh không hỗ trợ gửi tin nhắn.");
  }

  const botPerms = interaction.guild.members.me.permissionsIn(channel);
  if (!botPerms.has(PermissionFlagsBits.SendMessages)) {
    return interaction.editReply("❌ Bot không có quyền Send Messages.");
  }

  /* ================= MENTIONS ================= */

  let mentionText = buildMentionText({
    everyone: mentionEveryone,
    here: mentionHere,
    user: mentionUser,
    role: mentionRole,
  });

  if (!interaction.memberPermissions.has(PermissionFlagsBits.MentionEveryone)) {
    text = sanitizeMentions(text);
    mentionText = sanitizeMentions(mentionText);
  }

  /* ================= PAYLOAD ================= */

  let payload;

  if (useEmbed) {
    const embed = new EmbedBuilder()
      .setDescription(text)
      .setColor(parseHexColor(colorInput))
      .setTimestamp();

    if (title) embed.setTitle(title);
    if (author) embed.setAuthor({ name: author });
    if (footer)
      embed.setFooter({
        text: footer,
        iconURL: interaction.user.displayAvatarURL(),
      });
    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);

    payload = { content: mentionText || null, embeds: [embed] };
  } else {
    payload = { content: `${mentionText ? mentionText + " " : ""}${text}` };
  }

  /* ================= DELAY ================= */

  if (delay > 0) await sleep(delay * 1000);

  /* ================= SEND LOOP ================= */

  const sentMessages = [];

  for (let i = 0; i < spam; i++) {
    try {
      const msg = await channel.send(payload);
      sentMessages.push(msg);

      if (pin && i === 0) {
        try { await msg.pin(); } catch {}
      }

      if (crosspost && msg.crosspost) {
        try { await msg.crosspost(); } catch {}
      }

      if (react) {
        try { await msg.react(react); } catch {}
      }

      if (i < spam - 1) {
        let wait = interval;
        if (randomInterval) wait = Math.max(1, Math.floor(Math.random() * interval) + 1);
        await sleep(wait * 1000);
      }

    } catch (err) {
      console.error("[SAY][SEND ERROR]", err);
      break;
    }
  }

  /* ================= AUTO DELETE ================= */

  if (deleteAfter && sentMessages.length) {
    setTimeout(() => chunkDelete(sentMessages), deleteAfter * 1000);
  }

  /* ================= LOG ================= */

  writeLog({
    user: interaction.user.id,
    guild: interaction.guild.id,
    channel: channel.id,
    spam,
    delay,
    interval,
    embed: useEmbed,
    time: Date.now(),
    preview: text.slice(0, 120),
  });

  /* ================= FINAL ================= */

  return interaction.editReply(`✅ Đã gửi **${sentMessages.length}** tin nhắn thành công.`);
}

/* ===================================================================================== */

export default { data, execute };
