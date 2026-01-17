import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/cry";
const cooldown = new Map();

/* ============================================================
 * UTILS
 * ============================================================ */

function inCooldown(id) {
  const now = Date.now();
  const last = cooldown.get(id) || 0;
  if (now - last < COOLDOWN) return true;
  cooldown.set(id, now);
  return false;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function resolveTarget(client, message, args) {
  if (message.mentions.users.size) return message.mentions.users.first();

  if (args[0]) {
    const byId = await client.users.fetch(args[0]).catch(() => null);
    if (byId) return byId;
  }

  if (message.guild && args.length) {
    const key = args.join(" ").toLowerCase();
    const m = message.guild.members.cache.find(x =>
      x.user.username.toLowerCase().includes(key)
    );
    return m?.user || null;
  }

  return null;
}

async function getCryGif() {
  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    return data?.results?.[0]?.url || null;
  } catch {
    return null;
  }
}

/* ============================================================
 * TEXT
 * ============================================================ */

const TEXT_SELF = [
  "đang khóc một mình.",
  "ngồi khóc trong im lặng.",
  "khóc vì mệt mỏi.",
];

const TEXT_WITH_TARGET = [
  "khóc vì",
  "bật khóc trước mặt",
  "khóc khi nghĩ đến",
];

const TEXT_GENERAL = [
  "đang khóc.",
  "bật khóc.",
  "không kìm được nước mắt.",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "cry",
  aliases: ["khoc", "buon", "tuc"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Để khóc xong đã rồi hẵng khóc tiếp nha… 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getCryGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF cry lúc này, thử lại sau nhé.");
      }

      let desc;

      if (target && target.id !== message.author.id) {
        desc = `😭 **${message.author} ${pick(TEXT_WITH_TARGET)} ${target}**`;
      } else if (!target) {
        desc = `😭 **${message.author} ${pick(TEXT_GENERAL)}**`;
      } else {
        desc = `😭 **${message.author} ${pick(TEXT_SELF)}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0x5dade2)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Cry",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][CRY]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện cry.");
      } catch {}
    }
  },
};
