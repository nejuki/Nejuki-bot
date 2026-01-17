import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/slap"; // API slap anime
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

async function getSlapGif() {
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
  "tự tát mình một cái… đau thật 😅",
];

const TEXT_BOT = [
  "tát nhẹ bot… đừng giận nha 🤖",
];

const TEXT_NORMAL = [
  "tát thật mạnh vào mặt",
  "vỗ một cái vào má",
  "bất ngờ tát",
  "tát thẳng tay",
  "kéo lại gần và tát",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "slap",
  aliases: ["tat", "smack", "hit"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Khoan đã… tát xong còn kịp đau 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getSlapGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF slap lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `👋 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖👋 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `👋 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xff0000)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Slap",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][SLAP]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện slap.");
      } catch {}
    }
  },
};
