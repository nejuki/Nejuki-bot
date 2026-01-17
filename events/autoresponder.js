/* ============================================================
 * NEJUKI BOT — AUTO RESPONDER ENGINE v2 (OPS CORE)
 * Indexed • Priority • Embed • Anti-Spam
 * ============================================================ */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { EmbedBuilder } from "discord.js";

/* ================= PATH ================= */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, "../data/autoresponder.json");

/* ================= CACHE ================= */

let DB = { guilds: {} };
let INDEX = {}; // guildId -> { equals, starts, contains, ends, regex }

/* ================= LOAD / SAVE ================= */

export function reloadDB() {
  if (!fs.existsSync(DB_FILE)) {
    DB = { guilds: {} };
    fs.writeFileSync(DB_FILE, JSON.stringify(DB, null, 2));
  } else {
    DB = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  }
  buildIndex();
}

export function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(DB, null, 2));
  buildIndex();
}

export function getDB() {
  return DB;
}

/* ================= INDEX BUILDER ================= */

function buildIndex() {
  INDEX = {};

  for (const [gid, g] of Object.entries(DB.guilds || {})) {
    INDEX[gid] = {
      equals: new Map(),
      starts: [],
      ends: [],
      contains: [],
      regex: [],
      all: [],
    };

    for (const r of g.rules || []) {
      INDEX[gid].all.push(r);

      if (r.type === "equals") {
        INDEX[gid].equals.set(r.keyword, r);
      } else {
        INDEX[gid][r.type]?.push(r);
      }
    }

    // sort by priority DESC
    for (const k of ["starts", "ends", "contains", "regex", "all"]) {
      INDEX[gid][k].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    }
  }
}

/* ================= MATCH ================= */

function matchRule(rule, content) {
  switch (rule.type) {
    case "equals": return content === rule.keyword;
    case "starts": return content.startsWith(rule.keyword);
    case "ends": return content.endsWith(rule.keyword);
    case "contains": return content.includes(rule.keyword);
    case "regex":
      try { return new RegExp(rule.keyword, "i").test(content); }
      catch { return false; }
    default: return false;
  }
}

/* ================= COOLDOWN ================= */

const userCooldown = new Map();

function onCooldown(rule, userId) {
  const now = Date.now();

  if (rule.cooldown) {
    if (now - (rule.lastTrigger || 0) < rule.cooldown * 1000) return true;
  }

  const u = userCooldown.get(userId);
  if (u && now - u < 3000) return true; // anti spam user

  rule.lastTrigger = now;
  userCooldown.set(userId, now);
  return false;
}

/* ================= FILTER ================= */

function allow(rule, msg) {
  if (!rule.enabled) return false;
  if (rule.channel && rule.channel !== msg.channel.id) return false;
  if (rule.role && !msg.member?.roles.cache.has(rule.role)) return false;
  return true;
}

/* ================= SEND ================= */

async function sendReply(rule, msg) {
  const pick = Array.isArray(rule.reply)
    ? rule.reply[Math.floor(Math.random() * rule.reply.length)]
    : rule.reply;

  // embed json
  if (pick.startsWith("{") && pick.includes("title")) {
    try {
      const j = JSON.parse(pick);
      const emb = new EmbedBuilder(j);
      return msg.reply({ embeds: [emb] });
    } catch {}
  }

  // attachment
  if (pick.startsWith("http") && /\.(png|jpg|jpeg|gif|webp)$/i.test(pick)) {
    return msg.reply({ files: [pick] });
  }

  return msg.reply({ content: pick });
}

/* ================= EVENT ================= */

export default {
  name: "messageCreate",

  async execute(client, msg) {
    if (!msg.guild || msg.author.bot) return;

    const gid = msg.guild.id;
    const g = DB.guilds?.[gid];
    if (!g || !g.enabled) return;

    const idx = INDEX[gid];
    if (!idx) return;

    const content = msg.content.toLowerCase();

    /* ---------- FAST MATCH ---------- */

    // equals
    const eq = idx.equals.get(content);
    if (eq && allow(eq, msg) && !onCooldown(eq, msg.author.id)) {
      return sendReply(eq, msg);
    }

    // priority scan
    for (const group of ["starts", "ends", "contains", "regex"]) {
      for (const r of idx[group]) {
        if (!allow(r, msg)) continue;
        if (!matchRule(r, content)) continue;
        if (onCooldown(r, msg.author.id)) continue;

        return sendReply(r, msg);
      }
    }
  },
};

/* ================= INIT ================= */

reloadDB();
