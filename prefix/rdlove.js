import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const COOLDOWN = 5000;
const APIS = [
  "https://nekos.best/api/v2/hug",
  "https://nekos.best/api/v2/cuddle",
  "https://nekos.best/api/v2/kiss",
];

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

function randomPercent() {
  return Math.floor(Math.random() * 101); // 0-100
}

function pickRandomUser(guild, exceptId) {
  const users = guild.members.cache
    .filter(m => !m.user.bot && m.id !== exceptId)
    .map(m => m.user);

  if (!users.length) return null;
  return pick(users);
}

async function getRandomGif() {
  try {
    const api = pick(APIS);
    const res = await fetch(api);
    const data = await res.json();
    return data?.results?.[0]?.url || null;
  } catch (e) {
    console.error("[RDLOVE API]", e);
    return null;
  }
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "rdlove",
  aliases: ["lovetest", "match", "crush"],

  async execute(client, message) {
    try {
      if (!message.guild) {
        return message.reply("❌ Lệnh này chỉ dùng trong server.");
      }

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Đợi chút rồi ghép tiếp nha 😅");
      }

      const user1 = message.author;
      const user2 = pickRandomUser(message.guild, user1.id);

      if (!user2) {
        return message.reply("❌ Không tìm được ai để random cùng bạn.");
      }

      const percent = randomPercent();
      const heart = percent > 50 ? "❤️" : "💔";

      const gif = await getRandomGif();
      if (!gif) {
        return message.reply("❌ Không lấy được GIF từ API, thử lại sau nhé.");
      }

      const desc = `**${user1} ${heart} ${user2} hợp nhau ${percent}%**`;

      const embed = new EmbedBuilder()
        .setColor(percent > 50 ? 0xff4d6d : 0x5865f2)
        .setDescription(desc)
        .setImage(gif)
        .setFooter({
          text: "Nejuki • Random Love",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (err) {
      console.error("[PREFIX][RDLOVE]", err);
      try {
        await message.reply("❌ Lỗi khi thực hiện rdlove.");
      } catch {}
    }
  },
};
