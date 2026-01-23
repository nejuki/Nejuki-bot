/******************************************************************************************
 * AUTO RESPONDER ENGINE — MESSAGE PIPELINE
 ******************************************************************************************/

import fs from "fs";
import { EmbedBuilder } from "discord.js";

const DB_PATH = "./src/database/autoresponder.json";

/* cooldown[guild][ruleId][userId] */
const cooldown = {};
const rateLimit = {};

/* ========================================================================================
 * DB
 * ====================================================================================== */

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

/* ========================================================================================
 * MATCH ENGINE
 * ====================================================================================== */

function matchRule(rule, content) {
  switch (rule.match) {
    case "exact":
      return content === rule.trigger;
    case "contains":
      return content.includes(rule.trigger);
    case "starts":
      return content.startsWith(rule.trigger);
    case "ends":
      return content.endsWith(rule.trigger);
    case "regex":
      try {
        const r = new RegExp(rule.trigger, "i");
        return r.test(content);
      } catch {
        return false;
      }
    default:
      return false;
  }
}

/* ========================================================================================
 * EVENT
 * ====================================================================================== */

export default {
  name: "messageCreate",

  async execute(message) {
    try {
      if (!message.guild || message.author.bot) return;

      const db = loadDB();
      const rules = db[message.guild.id];
      if (!rules || !rules.length) return;

      const content = message.content.toLowerCase();

      const sorted = rules
        .filter(r => r.enabled)
        .sort((a, b) => b.priority - a.priority);

      for (const r of sorted) {
        if (!matchRule(r, content)) continue;

        /* ================= COOLDOWN ================= */

        if (!cooldown[message.guild.id]) cooldown[message.guild.id] = {};
        if (!cooldown[message.guild.id][r.id]) cooldown[message.guild.id][r.id] = {};

        const last = cooldown[message.guild.id][r.id][message.author.id] || 0;
        if (Date.now() - last < r.cooldown * 1000) continue;

        cooldown[message.guild.id][r.id][message.author.id] = Date.now();

        /* ================= RESPONSE PICK ================= */

        const text =
          r.responses[Math.floor(Math.random() * r.responses.length)];

        /* ================= SEND ================= */

        if (r.embed) {
          const embed = new EmbedBuilder()
            .setColor(0x5865f2)
            .setDescription(text);

          await message.reply({ embeds: [embed] });
        } else {
          await message.reply({ content: text });
        }

        /* ================= STATS ================= */

        r.stats.triggered++;
        r.stats.last = Date.now();
        saveDB(db);

        break; // only first matched rule
      }

    } catch (err) {
      console.error("[AUTO RESPONDER ENGINE ERROR]", err);
    }
  },
};
