import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s
const API_URL = "https://nekos.best/api/v2/pat";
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

async function getPatGif() {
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
  "tự xoa đầu mình một cái cho đỡ mệt.",
  "vỗ nhẹ đầu bản thân để trấn an.",
];

const TEXT_BOT = [
  "xoa đầu bot một cách thân thiện.",
  "vỗ nhẹ đầu bot như đang khen.",
];

const TEXT_NORMAL = [
  "xoa đầu",
  "vỗ nhẹ đầu",
  "đặt tay lên đầu và xoa nhẹ",
  "xoa đầu một cách thân thiện",
  "vỗ đầu một cái cho đỡ căng thẳng",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "pat",
  aliases: ["xoadau", "patpat", "vodaudau"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ thôi, để cái pat trước kịp xong đã 😅");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getPatGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF pat lúc này, thử lại sau nhé.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `🫳 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖🫳 **${message.author} ${pick(TEXT_BOT)}**`;
      } else {
        desc = `🫳 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xffd966)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Pat",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][PAT]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện pat.");
      } catch {}
    }
  },
};
