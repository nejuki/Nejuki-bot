import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  Routes,
  REST,
} from "discord.js";

import fs from "fs";
import path from "path";
import os from "os";
import { fileURLToPath, pathToFileURL } from "url";

/* =====================================================
   PATH
===================================================== */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, "..");

const DIR = {
  slash: path.join(ROOT, "commands"),
  prefix: path.join(ROOT, "prefix"),
  events: path.join(ROOT, "events"),
};

/* =====================================================
   UTILS
===================================================== */

function scan(dir) {
  let res = [];
  if (!fs.existsSync(dir)) return res;

  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    const s = fs.statSync(full);

    if (s.isDirectory()) res = res.concat(scan(full));
    else if (f.endsWith(".js")) res.push(full);
  }
  return res;
}

async function smartImport(fp) {
  try {
    const m = await import(pathToFileURL(fp) + `?v=${Date.now()}`);
    return m.default ?? m;
  } catch {
    const { createRequire } = await import("module");
    const r = createRequire(import.meta.url);
    delete r.cache?.[fp];
    const m = r(fp);
    return m.default ?? m;
  }
}

function fmt(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

/* =====================================================
   PROGRESS UI
===================================================== */

async function update(i, p, msg) {
  const bar = "█".repeat(Math.floor(p / 10)) + "░".repeat(10 - Math.floor(p / 10));
  await i.editReply({
    content:
      "⚙ **NEJUKI OPS PANEL**\n" +
      `📊 ${bar} ${p}%\n` +
      `🔹 ${msg}`,
  });
}

/* =====================================================
   COMMAND
===================================================== */

export default {
  data: new SlashCommandBuilder()
    .setName("sys")
    .setDescription("Nejuki Bot Operations Panel")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    /* -------- reload -------- */

    .addSubcommandGroup(g =>
      g.setName("reload").setDescription("Reload system modules")

        .addSubcommand(s =>
          s.setName("slash").setDescription("Reload & deploy GLOBAL slash commands")
        )

        .addSubcommand(s =>
          s.setName("prefix").setDescription("Reload prefix commands runtime")
        )

        .addSubcommand(s =>
          s.setName("events").setDescription("Reload event handlers")
        )
    )

    /* -------- stats -------- */

    .addSubcommand(s =>
      s.setName("stats").setDescription("System resource usage")
    )

    /* -------- gc -------- */

    .addSubcommand(s =>
      s.setName("gc").setDescription("Force garbage collection (if enabled)")
    )

    /* -------- ping -------- */

    .addSubcommand(s =>
      s.setName("ping").setDescription("Bot & API latency")
    ),

  /* ===================================================== */

  async execute(interaction, client) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "⛔ Bạn không có quyền sử dụng OPS PANEL.",
        ephemeral: true,
      });
    }

    await interaction.reply({
      content: "⚙ **NEJUKI OPS PANEL**\n🚀 Initializing...",
      ephemeral: true,
    });

    const startAll = Date.now();
    const group = interaction.options.getSubcommandGroup();
    const sub = interaction.options.getSubcommand();

    /* =====================================================
       RELOAD PREFIX
    ===================================================== */

    if (group === "reload" && sub === "prefix") {
      const files = scan(DIR.prefix);
      const total = files.length || 1;

      client.prefix.clear();

      let ok = 0, fail = 0, step = 0;

      for (const f of files) {
        step++;
        await update(interaction, Math.floor((step / total) * 100), `Prefix: ${path.basename(f)}`);

        try {
          const cmd = await smartImport(f);
          const name = cmd.name || cmd.config?.name;
          const run = cmd.execute || cmd.run;

          if (!name || typeof run !== "function") throw "Invalid format";

          client.prefix.set(name, { ...cmd, run });
          for (const a of cmd.aliases || []) client.prefix.set(a, { ...cmd, run });

          ok++;
        } catch (e) {
          fail++;
          console.error("PREFIX RELOAD FAIL:", f, e);
        }
      }

      return interaction.editReply({
        content:
          "♻ **PREFIX RELOADED**\n\n" +
          `✅ Loaded : ${ok}\n` +
          `❌ Failed : ${fail}\n` +
          `⏱ Time   : ${((Date.now() - startAll) / 1000).toFixed(2)}s`,
      });
    }

    /* =====================================================
       RELOAD EVENTS
    ===================================================== */

    if (group === "reload" && sub === "events") {
      const files = scan(DIR.events);
      const total = files.length || 1;

      let ok = 0, fail = 0, step = 0;

      for (const f of files) {
        step++;
        await update(interaction, Math.floor((step / total) * 100), `Event: ${path.basename(f)}`);

        try {
          const ev = await smartImport(f);
          const name = ev.name;
          const run = ev.execute || ev.run;

          if (!name || typeof run !== "function") throw "Invalid event";

          client.removeAllListeners(name);
          client.on(name, (...a) => run(client, ...a));
          ok++;
        } catch (e) {
          fail++;
          console.error("EVENT RELOAD FAIL:", f, e);
        }
      }

      return interaction.editReply({
        content:
          "♻ **EVENTS RELOADED**\n\n" +
          `✅ Loaded : ${ok}\n` +
          `❌ Failed : ${fail}\n` +
          `⏱ Time   : ${((Date.now() - startAll) / 1000).toFixed(2)}s`,
      });
    }

    /* =====================================================
       RELOAD SLASH + DEPLOY GLOBAL
    ===================================================== */

    if (group === "reload" && sub === "slash") {
      const files = scan(DIR.slash).filter(f => !f.endsWith("sys.js"));
      const total = files.length || 1;

      client.slash.clear();
      const body = [];

      let ok = 0, fail = 0, step = 0;

      for (const f of files) {
        step++;
        await update(interaction, Math.floor((step / total) * 80), `Slash: ${path.basename(f)}`);

        try {
          const cmd = await smartImport(f);
          if (!cmd?.data || !cmd.execute) throw "Invalid slash command";

          client.slash.set(cmd.data.name, cmd);
          body.push(cmd.data.toJSON());
          ok++;
        } catch (e) {
          fail++;
          console.error("SLASH RELOAD FAIL:", f, e);
        }
      }

      await update(interaction, 90, "Deploying GLOBAL to Discord API...");

      try {
        const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);
        await rest.put(
          Routes.applicationCommands(process.env.CLIENT_ID),
          { body }
        );
      } catch (e) {
        console.error("GLOBAL DEPLOY FAILED:", e);
        return interaction.editReply({
          content:
            "🔥 **GLOBAL DEPLOY FAILED**\n" +
            "Discord API từ chối cập nhật.\n" +
            "➡ Xem console để biết chi tiết.",
        });
      }

      await update(interaction, 100, "Completed");

      return interaction.editReply({
        content:
          "🚀 **SLASH RELOADED & DEPLOYED (GLOBAL)**\n\n" +
          `✅ Loaded : ${ok}\n` +
          `❌ Failed : ${fail}\n` +
          `🌍 Scope  : GLOBAL\n` +
          `⏱ Time   : ${((Date.now() - startAll) / 1000).toFixed(2)}s`,
      });
    }

    /* =====================================================
       STATS
    ===================================================== */

    if (sub === "stats") {
      const mem = process.memoryUsage();
      const used = (mem.rss / 1024 / 1024).toFixed(1);
      const heap = (mem.heapUsed / 1024 / 1024).toFixed(1);
      const cpu = os.loadavg()[0].toFixed(2);

      return interaction.editReply({
        content:
          "📊 **SYSTEM STATS**\n\n" +
          `🧠 RAM RSS  : ${used} MB\n` +
          `📦 Heap     : ${heap} MB\n` +
          `⚙ CPU Load : ${cpu}\n` +
          `⏱ Uptime   : ${fmt(process.uptime() * 1000)}`,
      });
    }

    /* =====================================================
       GC
    ===================================================== */

    if (sub === "gc") {
      if (typeof global.gc !== "function") {
        return interaction.editReply({
          content:
            "⚠ Garbage Collector chưa bật.\n" +
            "Khởi động bot với: `node --expose-gc bot.js`",
        });
      }

      const before = process.memoryUsage().rss;
      global.gc();
      const after = process.memoryUsage().rss;

      return interaction.editReply({
        content:
          "🧹 **GARBAGE COLLECTION COMPLETE**\n\n" +
          `Before: ${(before / 1024 / 1024).toFixed(1)} MB\n` +
          `After : ${(after / 1024 / 1024).toFixed(1)} MB`,
      });
    }

    /* =====================================================
       PING
    ===================================================== */

    if (sub === "ping") {
      const sent = Date.now();
      await interaction.editReply({ content: "🏓 Pinging..." });
      const diff = Date.now() - sent;

      return interaction.editReply({
        content:
          "🏓 **PING**\n\n" +
          `🤖 Bot: ${diff}ms\n` +
          `🌐 API: ${Math.round(client.ws.ping)}ms`,
      });
    }
  },
};
