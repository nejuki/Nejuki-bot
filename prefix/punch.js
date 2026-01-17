import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 4000; // 4s

const API_URL = "https://nekos.best/api/v2/punch";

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

async function getPunchGif() {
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
  "vung tay đấm vào không khí để xả stress.",
  "tự luyện tập một cú đấm cho tỉnh người.",
  "tung một cú đấm thử lực.",
];

const TEXT_BOT = [
  "đấm thẳng tay vào bot.",
  "cho bot ăn trọn một cú.",
];

const TEXT_NORMAL = [
  "ra đòn mạnh vào",
  "tung cú đấm thẳng mặt",
  "nện một cú không thương tiếc vào",
  "đấm bay đối thủ là",
  "dồn lực tung cú đấm vào",
];

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "punch",
  aliases: ["dam", "hit", "smash"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ đã, để tay hồi lực rồi hãy đấm tiếp.");
      }

      const target = await resolveTarget(client, message, args);
      const gif = await getPunchGif();

      if (!gif) {
        return message.reply("❌ Không lấy được GIF punch lúc này, thử lại sau.");
      }

      let desc;

      if (!target || target.id === message.author.id) {
        desc = `🥊 **${message.author} ${pick(TEXT_SELF)}**`;
      } else if (target.bot) {
        desc = `🤖🥊 **${message.author} ${pick(TEXT_BOT)} ${target}**`;
      } else {
        desc = `🥊 **${message.author} ${pick(TEXT_NORMAL)} ${target}**`;
      }

      const embed = new EmbedBuilder()
        .setColor(0xe53935)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Punch",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][PUNCH]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện punch.");
      } catch {}
    }
  },
};
