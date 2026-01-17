/* ============================================================
 * NEJ!PODCAST — RANDOM PODCAST FROM API
 * Embed info + MP3 attachment
 * ============================================================ */

import { EmbedBuilder, AttachmentBuilder } from "discord.js";
import fetch from "node-fetch";

/* ============================================================
 * CONFIG
 * ============================================================ */

const CONFIG = {
  cooldown: 15000, // 15s / user
  footer: "🎧 DailyVibes • Podcast ngẫu nhiên",
  maxRetries: 3,
  apiEndpoint: "https://podcast-api.netlify.app/api/podcasts/random", // ví dụ API
};

/* ============================================================
 * COOLDOWN SYSTEM
 * ============================================================ */

const cooldownMap = new Map();

function isOnCooldown(userId) {
  const last = cooldownMap.get(userId) || 0;
  return Date.now() - last < CONFIG.cooldown;
}

function setCooldown(userId) {
  cooldownMap.set(userId, Date.now());
}

/* ============================================================
 * UTIL
 * ============================================================ */

async function fetchPodcastData() {
  for (let i = 0; i < CONFIG.maxRetries; i++) {
    try {
      const res = await fetch(CONFIG.apiEndpoint);
      if (!res.ok) continue;
      const data = await res.json();
      if (!data.title || !data.audio) continue;
      return data;
    } catch (err) {
      if (i === CONFIG.maxRetries - 1) throw err;
    }
  }
  throw new Error("Cannot fetch podcast from API");
}

async function fetchPodcastBuffer(url) {
  for (let i = 0; i < CONFIG.maxRetries; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const buffer = await res.arrayBuffer();
      return Buffer.from(buffer);
    } catch (err) {
      if (i === CONFIG.maxRetries - 1) throw err;
    }
  }
  throw new Error("Cannot fetch MP3 from URL");
}

/* ============================================================
 * COMMAND EXPORT
 * ============================================================ */

export default {
  name: "podcast",
  aliases: ["cast", "radio"],

  /**
   * @param {import("discord.js").Client} client
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(client, message, args) {
    try {
      if (isOnCooldown(message.author.id)) {
        return message.reply("⏳ Hãy chờ một chút trước khi lấy podcast mới!");
      }
      setCooldown(message.author.id);

      const podcast = await fetchPodcastData();
      const buffer = await fetchPodcastBuffer(podcast.audio);

      const attachment = new AttachmentBuilder(buffer, {
        name: `${podcast.title}.mp3`,
        description: podcast.description || "Podcast ngẫu nhiên",
      });

      const embed = new EmbedBuilder()
        .setTitle(`🎙️ ${podcast.title}`)
        .setDescription(podcast.description || "Không có mô tả")
        .addFields([
          { name: "Tác giả", value: podcast.author || "Unknown", inline: true },
          { name: "Nguồn", value: `[Link](${podcast.url || podcast.audio})`, inline: true },
        ])
        .setFooter({ text: CONFIG.footer })
        .setTimestamp()
        .setColor(0x1abc9c);

      await message.channel.send({ embeds: [embed], files: [attachment] });
    } catch (err) {
      console.error("[PODCAST ERROR]", err);
      await message.reply("❌ Có lỗi xảy ra khi gửi podcast 😢");
    }
  },
};
