import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/angry"; // API angry anime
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

async function getAngryGif() {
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
  "tức giận với chính mình… deep feelings 😤",
];

const TEXT_BOT = [
  "giận bot rồi à? 🤖",
];

const TEXT_NORMAL = [
  "tức giận với",
  "giận dữ nhìn",
  "gầm gừ trước mặt",
  "bùng nổ cơn giận với",
  "tức tối cực độ với",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "angry",
  aliases: ["mad", "fury", "tucgian"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Khoan đã… cơn giận chưa kịp hạ 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getAngryGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF angry lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `😤 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖😤 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `😡 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xff4500)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Angry",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][ANGRY]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện angry.");
      } catch {}
    }
  },
};
