// =====================================================
// NEJUKI READFILE — BOT LARGE VERSION
// PREFIX: nej!rf | nej!readfile
// =====================================================

import fs from "fs";
import path from "path";
import { EmbedBuilder } from "discord.js";

// =====================================================
// CONFIG
// =====================================================

const PREFIXES = ["nej!rf", "nej!readfile"];
const PAGE_LINES = 25;
const MAX_FILE_SIZE = 1024 * 1024 * 2; // 2MB
const DATA_DIR = "./data/readfile";
const EXPORT_DIR = "./data/readfile/exports";

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });

// =====================================================
// UI CONSTANTS
// =====================================================

const UI = {
  COLOR_MAIN: 0x77dd77,
  COLOR_WARN: 0xffcc00,
  COLOR_ERROR: 0xff6b6b,
  ICON_PREV: "⬅️",
  ICON_NEXT: "➡️",
  ICON_STOP: "⏹️"
};

// =====================================================
// SAFE SEND (KHÔNG GIẢ ĐỊNH FRAMEWORK)
// =====================================================

async function safeSend(message, payload) {
  if (message.channel?.send) return message.channel.send(payload);
  if (message.send) return message.send(payload);
  throw new Error("No valid send method");
}

// =====================================================
// SYNTAX DETECT
// =====================================================

function detectLanguage(filename = "") {
  const ext = filename.split(".").pop()?.toLowerCase();
  const map = {
    js: "js",
    ts: "ts",
    json: "json",
    py: "python",
    env: "env",
    md: "md",
    html: "html",
    css: "css",
    txt: ""
  };
  return map[ext] ?? "";
}

// =====================================================
// EMBED BUILDERS
// =====================================================

function buildGuideEmbed(message) {
  return new EmbedBuilder()
    .setColor(UI.COLOR_WARN)
    .setTitle("📎 READFILE — HƯỚNG DẪN")
    .setDescription(
      "**Bạn chưa gửi file đính kèm.**\n\n" +
      "**Cách dùng đúng:**\n" +
      "`nej!rf` hoặc `nej!readfile` + **đính kèm file**\n\n" +
      "**Hỗ trợ:**\n" +
      "• Đọc code\n" +
      "• Multi-page\n" +
      "• Export\n"
    )
    .setFooter({
      text: `${message.guild?.name ?? "Nejuki Bot"} • ReadFile`,
      iconURL: message.guild?.iconURL?.() ?? null
    })
    .setTimestamp();
}

function buildFileInfoEmbed(file, content) {
  const lines = content.split("\n").length;
  const timeEstimate = Math.min(5, Math.ceil(lines / 200));

  return new EmbedBuilder()
    .setColor(UI.COLOR_MAIN)
    .setTitle("📄 FILE INFO")
    .addFields(
      { name: "📛 Tên file", value: file.name, inline: true },
      { name: "📦 Dung lượng", value: `${(file.size / 1024).toFixed(2)} KB`, inline: true },
      { name: "📄 Số dòng", value: `${lines}`, inline: true },
      { name: "⏱️ Ước tính đọc", value: `~${timeEstimate}s`, inline: true }
    )
    .setTimestamp();
}

function buildPageEmbed({ content, page, total, lang }) {
  return new EmbedBuilder()
    .setColor(UI.COLOR_MAIN)
    .setDescription(
      "```" + lang + "\n" +
      content +
      "\n```"
    )
    .setFooter({ text: `Trang ${page}/${total}` })
    .setTimestamp();
}

// =====================================================
// FILE FETCH
// =====================================================

async function fetchAttachment(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Fetch failed");
  return res.text();
}

// =====================================================
// PAGINATION CORE
// =====================================================

async function paginate(message, pages, lang) {
  let index = 0;

  const msg = await safeSend(message, {
    embeds: [buildPageEmbed({
      content: pages[index],
      page: index + 1,
      total: pages.length,
      lang
    })]
  });

  if (!msg.react) return;

  await msg.react(UI.ICON_PREV);
  await msg.react(UI.ICON_NEXT);
  await msg.react(UI.ICON_STOP);

  const collector = msg.createReactionCollector({
    time: 1000 * 60 * 5
  });

  collector.on("collect", async (reaction, user) => {
    if (user.bot) return;

    if (reaction.emoji.name === UI.ICON_PREV) {
      index = index > 0 ? index - 1 : pages.length - 1;
    }
    if (reaction.emoji.name === UI.ICON_NEXT) {
      index = (index + 1) % pages.length;
    }
    if (reaction.emoji.name === UI.ICON_STOP) {
      collector.stop();
      return;
    }

    await msg.edit({
      embeds: [buildPageEmbed({
        content: pages[index],
        page: index + 1,
        total: pages.length,
        lang
      })]
    });

    await reaction.users.remove(user.id).catch(() => {});
  });

  collector.on("end", async () => {
    msg.reactions.removeAll().catch(() => {});
  });
}

// =====================================================
// MAIN EXECUTE
// =====================================================

async function runReadFile(message) {
  try {
    const content = message.content?.toLowerCase() ?? "";
    if (!PREFIXES.some(p => content.startsWith(p))) return;

    const attachment = message.attachments?.first?.();
    if (!attachment) {
      return safeSend(message, { embeds: [buildGuideEmbed(message)] });
    }

    if (attachment.size > MAX_FILE_SIZE) {
      return safeSend(message, {
        embeds: [
          new EmbedBuilder()
            .setColor(UI.COLOR_ERROR)
            .setDescription("❌ File quá lớn (tối đa 2MB)")
        ]
      });
    }

    const raw = await fetchAttachment(attachment.url);
    const lines = raw.split("\n");
    const pages = [];

    for (let i = 0; i < lines.length; i += PAGE_LINES) {
      pages.push(lines.slice(i, i + PAGE_LINES).join("\n"));
    }

    const lang = detectLanguage(attachment.name);

    await safeSend(message, {
      embeds: [buildFileInfoEmbed(attachment, raw)]
    });

    await paginate(message, pages, lang);

    // EXPORT FILE
    const exportPath = path.join(EXPORT_DIR, `${Date.now()}_${attachment.name}.txt`);
    fs.writeFileSync(exportPath, raw);

  } catch (err) {
    console.error("[READFILE ERROR]", err);
    await safeSend(message, {
      embeds: [
        new EmbedBuilder()
          .setColor(UI.COLOR_ERROR)
          .setTitle("💥 READFILE ERROR")
          .setDescription("Có lỗi xảy ra khi đọc file.")
      ]
    });
  }
}

// =====================================================
// METADATA
// =====================================================

export const name = "readfile";
export const description = "Đọc file người dùng gửi (bot lớn)";
export default {
  name: "readfile",
  aliases: ["rf"],

  async execute(message, client) {
    try {
      // gọi lại hàm execute cũ của bạn
      return await runReadFile(message, client);
    } catch (e) {
      console.error("[READFILE FIX]", e);
      if (message?.channel?.send) {
        message.channel.send("❌ Readfile gặp lỗi.");
      }
    }
  }
};
