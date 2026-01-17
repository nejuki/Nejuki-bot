import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/happy";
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

async function getHappyGif() {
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
  "đang rất vui.",
  "tâm trạng lên cao.",
  "cười không ngừng.",
];

const TEXT_WITH_TARGET = [
  "vui khi ở cạnh",
  "cười tươi với",
  "cảm thấy rất vui cùng",
];

const TEXT_GENERAL = [
  "đang cực kỳ vui.",
  "tâm trạng rất tốt.",
  "hôm nay thấy ổn áp.",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "happy",
  aliases: ["vui", "cuoi", "smile"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ thôi, để vui tiếp sau nhé 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getHappyGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF happy lúc này, thử lại sau nhé.");
      }

      let desc;

      if (target && target.id !== message.author.id) {
        desc = `😄 **${message.author} ${pick(TEXT_WITH_TARGET)} ${target}**`;
      } else if (!target) {
        desc = `😄 **${message.author} ${pick(TEXT_GENERAL)}**`;
      } else {
        desc = `😄 **${message.author} ${pick(TEXT_SELF)}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0x2ecc71)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Happy",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][HAPPY]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện happy.");
      } catch {}
    }
  },
};
