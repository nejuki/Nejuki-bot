import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/kiss";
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

async function getKissGif() {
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
  "tự thưởng cho mình một nụ hôn động viên.",
  "tự chill bằng một nụ hôn tưởng tượng.",
];

const TEXT_BOT = [
  "bất ngờ hôn nhẹ bot.",
  "đặt một nụ hôn lên trán bot.",
];

const TEXT_NORMAL = [
  "trao một nụ hôn cho",
  "hôn nhẹ lên má của",
  "đặt một nụ hôn ngắn lên",
  "bất ngờ hôn",
  "kéo lại gần và hôn",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "kiss",
  aliases: ["hon", "honkiss", "chu"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Khoan đã… để nụ hôn trước kịp tan đã 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getKissGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF kiss lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `💋 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖💋 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `💋 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xff5fa2)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Kiss",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][KISS]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện kiss.");
      } catch {}
    }
  },
};
