import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/hug";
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

async function getHugGif() {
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
  "tự ôm mình một chút cho đỡ mệt.",
  "ôm nhẹ bản thân để lấy lại tinh thần.",
];

const TEXT_BOT = [
  "ôm bot một cái đầy thiện chí.",
  "kéo bot lại và ôm nhẹ.",
];

const TEXT_NORMAL = [
  "ôm chặt",
  "ôm nhẹ",
  "kéo lại gần và ôm",
  "ôm một cái thật nhanh",
  "ôm đầy thân thiện",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "hug",
  aliases: ["om", "hugme", "hugyou"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ thôi, để cái ôm trước kịp tan đã 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getHugGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF hug lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `🤗 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖🤗 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `🤗 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0x6be3ff)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Hug",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][HUG]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện hug.");
      } catch {}
    }
  },
};
