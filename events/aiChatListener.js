/******************************************************************************************
 * NEJUKI OPS CORE — AI CHAT ENGINE (EVENT)
 * -----------------------------------------------------------------------------
 * Features:
 *  - Auto-detect AI channel from DB
 *  - Per-user short-term memory
 *  - Global + per-user cooldown control
 *  - Image generation mode
 *  - File generation + auto cleanup
 *  - Centralized error handling
 *  - Extend-ready architecture
 *
 * Requirements:
 *  - OPENAI_API_KEY in .env
 *  - /set channel ai command configured
 ******************************************************************************************/

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";

/* ===================================================================================== */
/* CORE CONFIG */
/* ===================================================================================== */

const CORE = {
  CHAT_MODEL: "gpt-4.1-mini",
  IMAGE_MODEL: "gpt-image-1",

  MAX_MEMORY: 14,
  MAX_MESSAGE: 1900,

  USER_COOLDOWN: 4_000,
  GLOBAL_COOLDOWN: 800,

  FILE_LIFETIME: 20_000,

  SYSTEM_PROMPT:
    "Bạn là trợ lý AI trong Discord. Nói chuyện tự nhiên, lịch sự, súc tích. " +
    "Nếu người dùng yêu cầu tạo file, hãy xuất nội dung đầy đủ, rõ ràng để lưu thành file.",
};

/* ===================================================================================== */
/* PATH & STORAGE */
/* ===================================================================================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.resolve(__dirname, "../src/database/aiChannel.json");
const TMP_DIR = path.resolve(__dirname, "../tmp_ai");

/* ===================================================================================== */
/* OPENAI CLIENT */
/* ===================================================================================== */

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/* ===================================================================================== */
/* RUNTIME STATE */
/* ===================================================================================== */

const memoryStore = new Map(); // key: guild-user -> messages[]
const userCooldown = new Map();
let lastGlobalRequest = 0;

/* ===================================================================================== */
/* LOGGER */
/* ===================================================================================== */

function log(...args) {
  console.log("[AI]", ...args);
}

function logError(...args) {
  console.error("[AI][ERROR]", ...args);
}

/* ===================================================================================== */
/* DB LAYER */
/* ===================================================================================== */

function readDatabase() {
  if (!fs.existsSync(DB_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (err) {
    logError("DB parse failed:", err);
    return {};
  }
}

/* ===================================================================================== */
/* MEMORY LAYER */
/* ===================================================================================== */

function getMemoryKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getConversation(key) {
  if (!memoryStore.has(key)) memoryStore.set(key, []);
  return memoryStore.get(key);
}

function appendMemory(key, role, content) {
  const convo = getConversation(key);
  convo.push({ role, content });

  if (convo.length > CORE.MAX_MEMORY) {
    convo.splice(0, convo.length - CORE.MAX_MEMORY);
  }
}

function clearMemory(key) {
  memoryStore.delete(key);
}

/* ===================================================================================== */
/* COOLDOWN SYSTEM */
/* ===================================================================================== */

function checkUserCooldown(userId) {
  const last = userCooldown.get(userId) || 0;
  if (Date.now() - last < CORE.USER_COOLDOWN) return true;
  userCooldown.set(userId, Date.now());
  return false;
}

function checkGlobalCooldown() {
  if (Date.now() - lastGlobalRequest < CORE.GLOBAL_COOLDOWN) return true;
  lastGlobalRequest = Date.now();
  return false;
}

/* ===================================================================================== */
/* INTENT DETECTION */
/* ===================================================================================== */

function detectIntent(text = "") {
  const t = text.toLowerCase();

  if (/(vẽ|tạo ảnh|ảnh|generate image|draw|picture)/i.test(t)) return "image";
  if (/(tạo file|xuất file|export|save file|lưu file)/i.test(t)) return "file";

  return "chat";
}

/* ===================================================================================== */
/* OPENAI WRAPPERS */
/* ===================================================================================== */

async function runChatCompletion(messages) {
  const res = await openai.chat.completions.create({
    model: CORE.CHAT_MODEL,
    temperature: 0.7,
    max_tokens: 900,
    messages,
  });

  return res.choices[0]?.message?.content;
}

async function runImageGeneration(prompt) {
  const res = await openai.images.generate({
    model: CORE.IMAGE_MODEL,
    prompt,
    size: "1024x1024",
  });

  return res.data?.[0]?.url;
}

/* ===================================================================================== */
/* FILE SYSTEM */
/* ===================================================================================== */

function ensureTmpDir() {
  if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });
}

function writeTempFile(content) {
  ensureTmpDir();

  const fileName = `ai_${Date.now()}.txt`;
  const filePath = path.join(TMP_DIR, fileName);

  fs.writeFileSync(filePath, content);
  return filePath;
}

function scheduleFileCleanup(filePath) {
  setTimeout(() => {
    try {
      fs.unlinkSync(filePath);
    } catch {}
  }, CORE.FILE_LIFETIME);
}

/* ===================================================================================== */
/* MESSAGE GUARDS */
/* ===================================================================================== */

function isValidMessage(message) {
  if (!message.guild) return false;
  if (message.author.bot) return false;
  if (!message.content) return false;
  return true;
}

function isAiChannel(message, db) {
  const cfg = db[message.guild.id];
  if (!cfg) return false;
  if (cfg.system !== "ai") return false;
  if (cfg.channelId !== message.channel.id) return false;
  return true;
}

/* ===================================================================================== */
/* EVENT EXPORT */
/* ===================================================================================== */

export default {
  name: "messageCreate",

  async execute(message) {
    try {
      /* ================= PRE-FILTER ================= */

      if (!isValidMessage(message)) return;

      const db = readDatabase();
      if (!isAiChannel(message, db)) return;

      /* ================= RATE LIMIT ================= */

      if (checkUserCooldown(message.author.id)) return;
      if (checkGlobalCooldown()) return;

      /* ================= CONTEXT ================= */

      const memoryKey = getMemoryKey(message.guild.id, message.author.id);
      const intent = detectIntent(message.content);

      await message.channel.sendTyping();

      /* ================= IMAGE ================= */

      if (intent === "image") {
        const url = await runImageGeneration(message.content);

        if (!url) {
          return message.reply("❌ Không thể tạo ảnh lúc này, thử lại sau nhé.");
        }

        return message.reply({
          content: "🖼 Ảnh mình vừa tạo cho bạn:",
          files: [url],
          allowedMentions: { repliedUser: false },
        });
      }

      /* ================= CHAT CONTEXT ================= */

      appendMemory(memoryKey, "user", message.content);

      const messages = [
        { role: "system", content: CORE.SYSTEM_PROMPT },
        ...getConversation(memoryKey),
      ];

      const reply = await runChatCompletion(messages);

      if (!reply) {
        return message.reply("😥 Mình chưa nghĩ ra câu trả lời rồi.");
      }

      appendMemory(memoryKey, "assistant", reply);

      /* ================= FILE MODE ================= */

      if (intent === "file") {
        const filePath = writeTempFile(reply);

        await message.reply({
          content: "📄 File của bạn đây:",
          files: [filePath],
          allowedMentions: { repliedUser: false },
        });

        scheduleFileCleanup(filePath);
        return;
      }

      /* ================= NORMAL CHAT ================= */

      await message.reply({
        content: reply.slice(0, CORE.MAX_MESSAGE),
        allowedMentions: { repliedUser: false },
      });

    } catch (err) {
      logError("Unhandled AI listener error:", err);
    }
  },
};
