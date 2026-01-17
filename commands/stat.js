import fs from "fs";
import path from "path";
import {
  SlashCommandBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} from "discord.js";
import { createCanvas, loadImage } from "canvas";

/* ================= DB ================= */

const DB_PATH = path.join(process.cwd(), "data", "stats.json");

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function top(obj, limit = 10) {
  return Object.entries(obj || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

/* ================= CANVAS ================= */

async function renderPage(type, guild, db) {
  const canvas = createCanvas(900, 500);
  const ctx = canvas.getContext("2d");

  // background
  ctx.fillStyle = "#0b0f19";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "28px sans-serif";
  ctx.fillText(`Nejuki OPS Dashboard`, 30, 45);

  ctx.font = "20px sans-serif";
  ctx.fillText(`Server: ${guild.name}`, 30, 80);

  let y = 140;

  if (type === "server") {
    ctx.fillText(`Members: ${guild.memberCount}`, 40, y); y += 40;
    ctx.fillText(`Channels: ${guild.channels.cache.size}`, 40, y); y += 40;
    ctx.fillText(`Roles: ${guild.roles.cache.size}`, 40, y); y += 40;
    ctx.fillText(`Boosts: ${guild.premiumSubscriptionCount}`, 40, y);
  }

  if (type === "top") {
    ctx.fillText("Top Members:", 40, y); y += 40;
    const list = top(db.messages, 8);
    let i = 1;
    for (const [id, val] of list) {
      const m = await guild.members.fetch(id).catch(() => null);
      ctx.fillText(`${i}. ${m ? m.user.tag : "Unknown"} — ${val}`, 60, y);
      y += 32; i++;
    }
  }

  if (type === "message") {
    const total = Object.values(db.messages || {}).reduce((a, b) => a + b, 0);
    ctx.fillText(`Total Messages: ${total}`, 40, y); y += 40;
    ctx.fillText(`Tracked Users: ${Object.keys(db.messages || {}).length}`, 40, y);
  }

  if (type === "voice") {
    const total = Object.values(db.voice || {}).reduce((a, b) => a + b, 0);
    ctx.fillText(`Voice Minutes: ${total}`, 40, y); y += 40;
    ctx.fillText(`Tracked Users: ${Object.keys(db.voice || {}).length}`, 40, y);
  }

  if (type === "channel") {
    ctx.fillText("Top Channels:", 40, y); y += 40;
    const list = top(db.channels, 8);
    let i = 1;
    for (const [id, val] of list) {
      const ch = guild.channels.cache.get(id);
      ctx.fillText(`${i}. ${ch ? ch.name : "Unknown"} — ${val}`, 60, y);
      y += 32; i++;
    }
  }

  return canvas.toBuffer();
}

/* ================= UI ================= */

function buttons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("prev").setEmoji("⬅").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("next").setEmoji("➡").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("refresh").setEmoji("🔄").setStyle(ButtonStyle.Primary),
  );
}

const pages = ["server", "top", "message", "voice", "channel"];

/* ================= COMMAND ================= */

export const data = new SlashCommandBuilder()
  .setName("stat")
  .setDescription("📊 Nejuki OPS Statistics Dashboard");

export async function execute(interaction) {
  if (!interaction.inGuild())
    return interaction.reply({ content: "Guild only.", ephemeral: true });

  const db = loadDB();
  let page = 0;

  const buffer = await renderPage(pages[page], interaction.guild, db);
  const file = new AttachmentBuilder(buffer, { name: "stat.png" });

  const msg = await interaction.reply({
    files: [file],
    components: [buttons()],
    fetchReply: true,
  });

  const collector = msg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 5 * 60_000,
  });

  collector.on("collect", async (i) => {
    if (i.user.id !== interaction.user.id)
      return i.reply({ content: "⛔ Not your panel.", ephemeral: true });

    if (i.customId === "prev") page = (page - 1 + pages.length) % pages.length;
    if (i.customId === "next") page = (page + 1) % pages.length;

    const buffer = await renderPage(pages[page], interaction.guild, db);
    const file = new AttachmentBuilder(buffer, { name: "stat.png" });

    await i.update({ files: [file], components: [buttons()] });
  });

  collector.on("end", async () => {
    try { await msg.edit({ components: [] }); } catch {}
  });
}
