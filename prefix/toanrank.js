import fs from "fs";
import path from "path";
import { EmbedBuilder } from "discord.js";

/* ============================================================
 * STORAGE
 * ============================================================ */

const FILE = path.join("./data", "math_leaderboard.json");

function loadDB() {
  if (!fs.existsSync(FILE)) return {};
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "toanrank",
  aliases: ["leaderboard", "mathrank", "toptoan"],

  async execute(client, message) {
    try {
      const db = loadDB();

      const all = [];

      for (const gid in db) {
        for (const uid in db[gid]) {
          const u = db[gid][uid];
          all.push({
            uid,
            score: u.score || 0,
            correct: u.correct || 0,
            wrong: u.wrong || 0,
            streak: u.streak || 0,
          });
        }
      }

      if (!all.length) {
        return message.reply("📭 Chưa có ai làm bài toán nào cả.");
      }

      // gộp trùng user từ nhiều server
      const merged = {};

      for (const u of all) {
        if (!merged[u.uid]) {
          merged[u.uid] = { ...u };
        } else {
          merged[u.uid].score += u.score;
          merged[u.uid].correct += u.correct;
          merged[u.uid].wrong += u.wrong;
          merged[u.uid].streak = Math.max(merged[u.uid].streak, u.streak);
        }
      }

      const list = Object.entries(merged)
        .map(([uid, d]) => ({ uid, ...d }))
        .sort((a, b) => b.correct - a.correct)
        .slice(0, 10);

      let desc = "";

      for (let i = 0; i < list.length; i++) {
        const u = list[i];
        let name = "Unknown";

        try {
          const user = await client.users.fetch(u.uid);
          name = user.username;
        } catch {}

        desc += `**#${i + 1} — ${name}**\n`;
        desc += `> ✅ Đúng: ${u.correct} | ❌ Sai: ${u.wrong}\n`;
        desc += `> 🔥 Streak: ${u.streak} | 🏆 Điểm: ${u.score}\n\n`;
      }

      const embed = new EmbedBuilder()
        .setColor(0x9b59b6)
        .setTitle("🌍 BẢNG XẾP HẠNG TOÁN — TOÀN BOT")
        .setDescription(desc)
        .setFooter({
          text: "Nejuki Math System • Global Ranking",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

    } catch (e) {
      console.error("[TOANRANK]", e);
      try {
        await message.reply("❌ Không thể tải bảng xếp hạng."); 
      } catch {}
    }
  },
};
