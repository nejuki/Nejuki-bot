import fs from "fs";
import path from "path";
import { EmbedBuilder } from "discord.js";

/* ============================================================
 * STORAGE
 * ============================================================ */

const DATA_DIR = "./data";
const FILE = path.join(DATA_DIR, "math_leaderboard.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, "{}");

function loadDB() {
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

function saveDB(d) {
  fs.writeFileSync(FILE, JSON.stringify(d, null, 2));
}

/* ============================================================
 * UTILS
 * ============================================================ */

const cooldown = new Map();         // user
const usedQuestion = new Map();     // guild

const COOLDOWN = 6000;
const TIME_LIMIT = 20000;

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const shuffle = arr => arr.sort(() => Math.random() - 0.5);

function inCooldown(id) {
  const now = Date.now();
  const last = cooldown.get(id) || 0;
  if (now - last < COOLDOWN) return true;
  cooldown.set(id, now);
  return false;
}

/* ============================================================
 * HARD QUESTION ENGINE
 * ============================================================ */

function qAlgebra() {
  const x = rand(2, 8);
  const a = rand(2, 6);
  const b = rand(5, 12);
  const c = a * x * x + b * x;

  const opts = shuffle([x, x + 1, x - 1, rand(1, 10)]);
  return {
    cat: "📘 Đại số",
    q: `Giải phương trình: **${a}x² + ${b}x = ${c}**`,
    a: opts.map(v => `x = ${v}`),
    c: opts.indexOf(x),
  };
}

function qGeometry() {
  const r = rand(5, 15);
  const ans = Math.round(Math.PI * r * r);
  const opts = shuffle([ans, ans + 10, ans - 12, rand(50, 800)]);

  return {
    cat: "📐 Hình học",
    q: `Diện tích hình tròn bán kính ${r} ≈ ?`,
    a: opts.map(v => `${v}`),
    c: opts.indexOf(ans),
  };
}

function qCombinatorics() {
  const n = rand(6, 10);
  const k = 2;
  const ans = (n * (n - 1)) / 2;
  const opts = shuffle([ans, ans + 3, ans - 2, rand(5, 40)]);

  return {
    cat: "🧮 Tổ hợp",
    q: `Có bao nhiêu cách chọn 2 người từ ${n} người?`,
    a: opts.map(v => `${v}`),
    c: opts.indexOf(ans),
  };
}

function qLogic() {
  return {
    cat: "🧠 Logic",
    q: "Nếu hôm nay là Thứ Sáu, thì sau 45 ngày nữa là Thứ mấy?",
    a: ["Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu"],
    c: 1,
  };
}

/* ============================================================
 * API QUESTION (OPTIONAL)
 * ============================================================ */

async function apiQuestion() {
  try {
    const r = await fetch("https://opentdb.com/api.php?amount=1&category=19&type=multiple");
    const j = await r.json();
    const q = j.results?.[0];
    if (!q) return null;

    const answers = shuffle([...q.incorrect_answers, q.correct_answer]);
    return {
      cat: "🌐 API Math",
      q: decode(q.question),
      a: answers.map(x => decode(x)),
      c: answers.indexOf(q.correct_answer),
    };
  } catch {
    return null;
  }
}

function decode(t) {
  return t.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&");
}

/* ============================================================
 * QUESTION SELECTOR
 * ============================================================ */

async function getQuestion(gid) {
  if (!usedQuestion.has(gid)) usedQuestion.set(gid, new Set());
  const used = usedQuestion.get(gid);

  let q;
  do {
    if (Math.random() < 0.35) q = await apiQuestion();
    if (!q) q = pick([qAlgebra, qGeometry, qCombinatorics, qLogic])();
  } while (used.has(q.q));

  used.add(q.q);
  return q;
}

/* ============================================================
 * SCORE SYSTEM (PER GUILD)
 * ============================================================ */

function updateScore(gid, uid, correct) {
  const db = loadDB();

  if (!db[gid]) db[gid] = {};
  if (!db[gid][uid]) {
    db[gid][uid] = { score: 0, streak: 0, correct: 0, wrong: 0 };
  }

  if (correct) {
    db[gid][uid].score++;
    db[gid][uid].streak++;
    db[gid][uid].correct++;
  } else {
    db[gid][uid].streak = 0;
    db[gid][uid].wrong++;
  }

  saveDB(db);
  return db[gid][uid];
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "baitaptoan",
  aliases: ["math", "quiz", "toan"],

  async execute(client, message) {
    try {
      if (!message.guild) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ thôi… não chưa kịp load 😵‍💫");
      }

      const quiz = await getQuestion(message.guild.id);
      const reacts = ["🇦", "🇧", "🇨", "🇩"];

      let desc = `**${quiz.q}**\n\n`;
      quiz.a.forEach((x, i) => desc += `${reacts[i]} ${x}\n`);

      const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle(`🧠 Bài Tập Toán — ${quiz.cat}`)
        .setDescription(desc)
        .setFooter({ text: "Chọn bằng reaction • 20 giây" });

      const msg = await message.channel.send({ embeds: [embed] });
      for (const r of reacts) await msg.react(r);

      const collector = msg.createReactionCollector({ time: TIME_LIMIT });
      let done = false;

      collector.on("collect", async (r, u) => {
        if (u.bot || u.id !== message.author.id || done) return;
        done = true;

        const idx = reacts.indexOf(r.emoji.name);
        const ok = idx === quiz.c;

        const stat = updateScore(message.guild.id, u.id, ok);

        let res;

        if (ok) {
          res = EmbedBuilder.from(embed)
            .setColor(0x2ecc71)
            .setFooter({
              text: `✅ Đúng | Streak: ${stat.streak} | Tổng điểm: ${stat.score}`,
            });
        } else {
          res = EmbedBuilder.from(embed)
            .setColor(0xe74c3c)
            .setFooter({
              text: `❌ Sai | Đáp án: ${reacts[quiz.c]} | Streak reset`,
            });
        }

        await msg.edit({ embeds: [res] });
        collector.stop();
      });

    } catch (e) {
      console.error("[BAITAPTOAN]", e);
      try { await message.reply("❌ Lỗi khi tạo bài toán."); } catch {}
    }
  },
};
