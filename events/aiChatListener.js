/******************************************************************************************
 * AI CHAT ENGINE — CHATGPT-LIKE EXPERIENCE
 * - Text
 * - Images
 * - File generation
 ******************************************************************************************/

import fs from "fs";
import path from "path";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* ===================================================================================== */

const DB_PATH = "./src/database/aiChannel.json";
const TMP_DIR = "./tmp_ai";

if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

/* memory[guild-user] = [{role, content}] */
const memory = new Map();

/* cooldown */
const cooldown = new Map();

/* ===================================================================================== */

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function pushMemory(key, role, content) {
  if (!memory.has(key)) memory.set(key, []);
  const arr = memory.get(key);
  arr.push({ role, content });
  if (arr.length > 12) arr.shift(); // short-term memory
}

/* ===================================================================================== */

async function generateImage(prompt) {
  const img = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1024x1024",
  });

  return img.data[0].url;
}

/* ===================================================================================== */

function detectRequestType(text) {
  const t = text.toLowerCase();

  if (t.includes("vẽ") || t.includes("tạo ảnh") || t.includes("generate image"))
    return "image";

  if (t.includes("tạo file") || t.includes("xuất file") || t.includes("export"))
    return "file";

  return "chat";
}

/* ===================================================================================== */

export default {
  name: "messageCreate",

  async execute(message) {
    try {
      if (!message.guild) return;
      if (message.author.bot) return;

      const db = loadDB();
      const cfg = db[message.guild.id];
      if (!cfg) return;

      if (message.channel.id !== cfg.channelId) return;

      /* ================= COOLDOWN ================= */

      const last = cooldown.get(message.author.id) || 0;
      if (Date.now() - last < 4000) return;
      cooldown.set(message.author.id, Date.now());

      const key = `${message.guild.id}-${message.author.id}`;

      await message.channel.sendTyping();

      const type = detectRequestType(message.content);

      /* ================= IMAGE ================= */

      if (type === "image") {
        const url = await generateImage(message.content);

        return message.reply({
          content: "🖼 Ảnh mình tạo cho bạn đây:",
          files: [url],
        });
      }

      /* ================= CHAT / FILE ================= */

      pushMemory(key, "user", message.content);

      const completion = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content:
              "Bạn là trợ lý AI nói chuyện tự nhiên như ChatGPT trong Discord. Nếu người dùng yêu cầu tạo file, hãy trả về nội dung rõ ràng.",
          },
          ...(memory.get(key) || []),
        ],
        temperature: 0.7,
        max_tokens: 800,
      });

      const reply =
        completion.choices[0]?.message?.content ||
        "Mình chưa nghĩ ra câu trả lời rồi 😥";

      pushMemory(key, "assistant", reply);

      /* ================= FILE MODE ================= */

      if (type === "file") {
        const fileName = `ai_file_${Date.now()}.txt`;
        const filePath = path.join(TMP_DIR, fileName);

        fs.writeFileSync(filePath, reply);

        await message.reply({
          content: "📄 Mình đã tạo file cho bạn:",
          files: [filePath],
        });

        setTimeout(() => fs.unlinkSync(filePath), 15_000);
        return;
      }

      /* ================= NORMAL CHAT ================= */

      await message.reply({
        content: reply.slice(0, 1900),
        allowedMentions: { repliedUser: false },
      });

    } catch (err) {
      console.error("[AI CHAT ENGINE ERROR]", err);
    }
  },
};
