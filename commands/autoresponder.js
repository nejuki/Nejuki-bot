/******************************************************************************************
 * AUTO RESPONDER SYSTEM — ENTERPRISE VIETNAMESE EDITION
 * Discord.js v14
 * Slash Command + Message Listener
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} from "discord.js";

import fs from "fs";
import path from "path";

/* ========================================================================================
 * CẤU HÌNH
 * ====================================================================================== */

const DATA_DIR = "./data";
const DATA_FILE = path.join(DATA_DIR, "autoresponder.json");
const PER_PAGE = 5;

/* ========================================================================================
 * STORAGE
 * ====================================================================================== */

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(DATA_FILE))
  fs.writeFileSync(DATA_FILE, JSON.stringify({ rules: [] }, null, 2));

function loadDB() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveDB(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

/* ========================================================================================
 * UTIL
 * ====================================================================================== */

function genId() {
  return Math.random().toString(36).slice(2, 8);
}

function safeMention(text) {
  return text
    .replace(/@everyone/g, "@\u200beveryone")
    .replace(/@here/g, "@\u200bhere");
}

/* ========================================================================================
 * SLASH BUILDER
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("autoresponder")
  .setDescription("Hệ thống trả lời tự động chuyên nghiệp")

  /* ================= TẠO ================= */

  .addSubcommand(sc =>
    sc
      .setName("create")
      .setDescription("Tạo phản hồi tự động mới")

      .addStringOption(o =>
        o.setName("tukhoa").setDescription("Từ khóa kích hoạt").setRequired(true)
      )

      .addStringOption(o =>
        o
          .setName("kieu")
          .setDescription("Kiểu khớp")
          .setRequired(true)
          .addChoices(
            { name: "Chứa từ khóa", value: "contains" },
            { name: "Khớp chính xác", value: "exact" },
            { name: "Biểu thức Regex", value: "regex" }
          )
      )

      .addStringOption(o =>
        o.setName("traloi").setDescription("Nội dung trả lời").setRequired(true)
      )

      .addBooleanOption(o =>
        o.setName("embed").setDescription("Gửi bằng embed")
      )

      .addIntegerOption(o =>
        o
          .setName("cooldown")
          .setDescription("Thời gian chờ (giây)")
          .setMinValue(0)
          .setMaxValue(3600)
      )

      .addBooleanOption(o =>
        o.setName("cho_mention").setDescription("Cho phép @everyone / @here")
      )
  )

  /* ================= XÓA ================= */

  .addSubcommand(sc =>
    sc
      .setName("delete")
      .setDescription("Xóa phản hồi tự động")
      .addStringOption(o =>
        o.setName("id").setDescription("ID rule").setRequired(true)
      )
  )

  /* ================= CHỈNH ================= */

  .addSubcommand(sc =>
    sc
      .setName("edit")
      .setDescription("Chỉnh sửa phản hồi tự động")

      .addStringOption(o =>
        o.setName("id").setDescription("ID rule").setRequired(true)
      )

      .addStringOption(o =>
        o.setName("tukhoa").setDescription("Từ khóa mới")
      )

      .addStringOption(o =>
        o
          .setName("kieu")
          .setDescription("Kiểu khớp mới")
          .addChoices(
            { name: "Chứa từ khóa", value: "contains" },
            { name: "Khớp chính xác", value: "exact" },
            { name: "Biểu thức Regex", value: "regex" }
          )
      )

      .addStringOption(o =>
        o.setName("traloi").setDescription("Nội dung mới")
      )

      .addIntegerOption(o =>
        o
          .setName("cooldown")
          .setDescription("Cooldown mới (giây)")
          .setMinValue(0)
          .setMaxValue(3600)
      )

      .addBooleanOption(o =>
        o.setName("bat").setDescription("Bật / tắt rule")
      )
  )

  /* ================= DANH SÁCH ================= */

  .addSubcommand(sc =>
    sc
      .setName("list")
      .setDescription("Xem danh sách phản hồi tự động")
      .addIntegerOption(o =>
        o.setName("page").setDescription("Trang").setMinValue(1)
      )
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/* ========================================================================================
 * SLASH EXECUTION
 * ====================================================================================== */

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const db = loadDB();

  /* ================= CREATE ================= */

  if (sub === "create") {
    const rule = {
      id: genId(),
      keyword: interaction.options.getString("tukhoa"),
      match: interaction.options.getString("kieu"),
      reply: interaction.options.getString("traloi"),
      embed: interaction.options.getBoolean("embed") ?? false,
      cooldown: interaction.options.getInteger("cooldown") || 0,
      allowMention: interaction.options.getBoolean("cho_mention") ?? false,
      enabled: true,
      lastTrigger: 0,
      triggerCount: 0
    };

    db.rules.push(rule);
    saveDB(db);

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle("✅ Đã tạo phản hồi tự động")
      .addFields(
        { name: "ID", value: rule.id, inline: true },
        { name: "Từ khóa", value: rule.keyword, inline: true },
        { name: "Kiểu khớp", value: rule.match, inline: true },
        { name: "Cooldown", value: `${rule.cooldown}s`, inline: true },
        { name: "Embed", value: rule.embed ? "Có" : "Không", inline: true }
      );

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  /* ================= DELETE ================= */

  if (sub === "delete") {
    const id = interaction.options.getString("id");
    const index = db.rules.findIndex(r => r.id === id);

    if (index === -1)
      return interaction.reply({ content: "❌ Không tìm thấy ID.", ephemeral: true });

    db.rules.splice(index, 1);
    saveDB(db);

    return interaction.reply({ content: "✅ Đã xóa phản hồi tự động.", ephemeral: true });
  }

  /* ================= EDIT ================= */

  if (sub === "edit") {
    const id = interaction.options.getString("id");
    const rule = db.rules.find(r => r.id === id);

    if (!rule)
      return interaction.reply({ content: "❌ Không tìm thấy ID.", ephemeral: true });

    if (interaction.options.getString("tukhoa"))
      rule.keyword = interaction.options.getString("tukhoa");

    if (interaction.options.getString("kieu"))
      rule.match = interaction.options.getString("kieu");

    if (interaction.options.getString("traloi"))
      rule.reply = interaction.options.getString("traloi");

    if (interaction.options.getInteger("cooldown") !== null)
      rule.cooldown = interaction.options.getInteger("cooldown");

    if (interaction.options.getBoolean("bat") !== null)
      rule.enabled = interaction.options.getBoolean("bat");

    saveDB(db);

    return interaction.reply({ content: "✅ Đã cập nhật phản hồi tự động.", ephemeral: true });
  }

  /* ================= LIST ================= */

  if (sub === "list") {
    const page = interaction.options.getInteger("page") || 1;
    const total = db.rules.length;
    const maxPage = Math.max(1, Math.ceil(total / PER_PAGE));

    if (page > maxPage)
      return interaction.reply({ content: `❌ Chỉ có ${maxPage} trang.`, ephemeral: true });

    const start = (page - 1) * PER_PAGE;
    const items = db.rules.slice(start, start + PER_PAGE);

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle("📋 Danh sách Auto Responder")
      .setFooter({ text: `Trang ${page}/${maxPage} • Tổng: ${total}` });

    if (!items.length) {
      embed.setDescription("Chưa có phản hồi tự động nào.");
    } else {
      embed.setDescription(
        items
          .map(r =>
            `**ID:** \`${r.id}\`\n` +
            `• Từ khóa: \`${r.keyword}\`\n` +
            `• Kiểu: **${r.match}**\n` +
            `• Cooldown: **${r.cooldown}s**\n` +
            `• Trạng thái: **${r.enabled ? "Bật" : "Tắt"}**\n` +
            `• Đã kích hoạt: **${r.triggerCount}** lần`
          )
          .join("\n\n")
      );
    }

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

/* ========================================================================================
 * MESSAGE LISTENER
 * ====================================================================================== */

export async function onMessage(message) {
  if (!message.guild) return;
  if (message.author.bot) return;

  const db = loadDB();
  const content = message.content.toLowerCase();
  const now = Date.now();

  for (const rule of db.rules) {
    if (!rule.enabled) continue;

    if (rule.cooldown > 0 && now - rule.lastTrigger < rule.cooldown * 1000)
      continue;

    let matched = false;

    if (rule.match === "contains")
      matched = content.includes(rule.keyword.toLowerCase());

    if (rule.match === "exact")
      matched = content === rule.keyword.toLowerCase();

    if (rule.match === "regex") {
      try {
        matched = new RegExp(rule.keyword, "i").test(content);
      } catch {
        continue;
      }
    }

    if (!matched) continue;

    rule.lastTrigger = now;
    rule.triggerCount++;
    saveDB(db);

    let text = rule.reply;
    if (!rule.allowMention) text = safeMention(text);

    if (rule.embed) {
      const embed = new EmbedBuilder()
        .setColor(0x2b2d31)
        .setDescription(text);
      await message.channel.send({ embeds: [embed] });
    } else {
      await message.channel.send({ content: text });
    }

    break; // chỉ kích hoạt 1 rule
  }
}

export default { data, execute, onMessage };
