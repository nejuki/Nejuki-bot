import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/boop"; // API boop anime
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

async function getBoopGif() {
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
  "tự boop mũi mình… cute thật 😅",
];

const TEXT_BOT = [
  "boop nhẹ bot, đừng giận nha 🤖",
];

const TEXT_NORMAL = [
  "boop mũi",
  "đặt một cú boop dễ thương lên mũi",
  "boop bất ngờ",
  "nhẹ nhàng boop",
  "kéo lại gần và boop",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "boop",
  aliases: ["boopmũi", "boopnose"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Khoan đã… boop xong còn kịp cute 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getBoopGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF boop lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `👃 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖👃 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `👃 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xffb6c1)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Boop",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][BOOP]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện boop.");
      } catch {}
    }
  },
};
