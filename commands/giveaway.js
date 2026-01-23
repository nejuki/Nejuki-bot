/*****************************************************************************************
 * GIVEAWAY SYSTEM — lỗi con cak ba má m
 * Discord.js v14 | Con cak | Lỗi làm chó | Logs | Lily Annie
 *****************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import fs from "fs";
import path from "path";

/* =======================================================================================
 * CONFIG
 * ===================================================================================== */

const CONFIG = {
  dbPath: "./data/giveaways.json",
  logDir: "./data/giveaway_logs",
  tickRate: 5000,

  emojis: {
    enter: "<a:w111:1426622816437928046>",
    gift: "<a:gift:1441798270610309242>",
    crown: "<a:dailyvibes__34:1462102074216022172>",
    host: "<a:w_:1422385797201661962>",
    time: "<a:w_:1422385797201661962>",
    users: "<a:dailyvibes__46:1462102197507719179>",
    end: "<a:w111:1426622816437928046>",
    link: "<a:dailyvibes__34:1462102074216022172>",
    warn: "<:store_warning:1464225057479065652>",
    ok: "<:770592checkmark:1442053346260422728>",
    no: "<:874346wrong:1442053373397434418>n",
    reroll: "<a:loading:1464224393558229145>",
    list: "<a:dailyvibes__46:1462102197507719179>",
    lock: "<:dailyvibes__35:1462102083086848232>",
  },

  colors: {
    running: 0xf472b6,
    ended: 0x57f287,
    info: 0x5865f2,
    error: 0xed4245,
  },

  footer: "Nejuki Giveaway",
};

/* =======================================================================================
 * STORAGE
 * ===================================================================================== */

function ensureStorage() {
  if (!fs.existsSync(CONFIG.dbPath)) {
    fs.mkdirSync(path.dirname(CONFIG.dbPath), { recursive: true });
    fs.writeFileSync(CONFIG.dbPath, "[]");
  }
  if (!fs.existsSync(CONFIG.logDir)) {
    fs.mkdirSync(CONFIG.logDir, { recursive: true });
  }
}

function loadDB() {
  ensureStorage();
  return JSON.parse(fs.readFileSync(CONFIG.dbPath, "utf8"));
}

function saveDB(data) {
  fs.writeFileSync(CONFIG.dbPath, JSON.stringify(data, null, 2));
}

/* =======================================================================================
 * UTILS
 * ===================================================================================== */

const now = () => Date.now();

const rel = ts => `<t:${Math.floor(ts / 1000)}:R>`;

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function pick(arr, n) {
  return shuffle(arr).slice(0, n);
}

function days(ms) {
  return Math.floor(ms / 86400000);
}

/* =======================================================================================
 * EMBEDS
 * ===================================================================================== */

function embedRunning(gw) {
  const cond = [];

  if (gw.requireRole) cond.push(`${CONFIG.emojis.lock} Có role: <@&${gw.requireRole}>`);
  if (gw.blockRole) cond.push(`${CONFIG.emojis.lock} Không có role: <@&${gw.blockRole}>`);
  if (gw.minAccountDays) cond.push(`${CONFIG.emojis.lock} Account ≥ ${gw.minAccountDays} ngày`);
  if (gw.minJoinDays) cond.push(`${CONFIG.emojis.lock} Join ≥ ${gw.minJoinDays} ngày`);

  return new EmbedBuilder()
    .setColor(CONFIG.colors.running)
    .setTitle(`${CONFIG.emojis.gift} GIVEAWAY ĐANG DIỄN RA`)
    .setDescription(
      `${CONFIG.emojis.gift} **Phần thưởng:** ${gw.prize}\n` +
      `${CONFIG.emojis.crown} **Số người trúng:** ${gw.winners}\n` +
      `${CONFIG.emojis.users} **Tham gia:** ${gw.entries}\n` +
      `${CONFIG.emojis.time} **Kết thúc:** ${rel(gw.endAt)}\n` +
      `${CONFIG.emojis.host} **Tổ chức:** <@${gw.hostId}>\n\n` +
      (cond.length ? `**Điều kiện:**\n${cond.join("\n")}\n\n` : "") +
      `Nhấn ${CONFIG.emojis.enter} để tham gia!`
    )
    .setFooter({ text: CONFIG.footer })
    .setTimestamp(gw.endAt);
}

function embedEnded(gw, winnersText) {
  return new EmbedBuilder()
    .setColor(CONFIG.colors.ended)
    .setTitle(`${CONFIG.emojis.end} GIVEAWAY ĐÃ KẾT THÚC`)
    .setDescription(
      `${CONFIG.emojis.gift} **Phần thưởng:** ${gw.prize}\n` +
      `${CONFIG.emojis.crown} **Người trúng:** ${winnersText}\n` +
      `${CONFIG.emojis.host} **Tổ chức:** <@${gw.hostId}>\n\n` +
      `Người trúng hãy tạo ticket để nhận thưởng.`
    )
    .setFooter({ text: CONFIG.footer })
    .setTimestamp();
}

/* =======================================================================================
 * COMMAND
 * ===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("giveaway")
  .setDescription("🎉 Hệ thống Giveaway nâng cao")

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

  .addSubcommand(sc =>
    sc.setName("start")
      .setDescription("Tạo giveaway mới")
      .addStringOption(o => o.setName("prize").setDescription("Phần thưởng").setRequired(true))
      .addIntegerOption(o => o.setName("winners").setDescription("Số người trúng").setMinValue(1).setRequired(true))
      .addIntegerOption(o => o.setName("minutes").setDescription("Thời gian (phút)").setMinValue(1).setRequired(true))
      .addRoleOption(o => o.setName("require_role").setDescription("Bắt buộc có role"))
      .addRoleOption(o => o.setName("block_role").setDescription("Không được có role"))
      .addIntegerOption(o => o.setName("min_account_days").setDescription("Account tối thiểu bao nhiêu ngày").setMinValue(1))
      .addIntegerOption(o => o.setName("min_join_days").setDescription("Join server tối thiểu bao nhiêu ngày").setMinValue(1))
      .addUserOption(o => o.setName("host").setDescription("Người tổ chức"))
  )

  .addSubcommand(sc =>
    sc.setName("end")
      .setDescription("Kết thúc giveaway sớm")
      .addStringOption(o => o.setName("message_id").setDescription("ID giveaway").setRequired(true))
  )

  .addSubcommand(sc =>
    sc.setName("reroll")
      .setDescription("Quay lại người trúng")
      .addStringOption(o => o.setName("message_id").setDescription("ID giveaway").setRequired(true))
  )

  .addSubcommand(sc =>
    sc.setName("list")
      .setDescription("Danh sách giveaway đang chạy")
  );

/* =======================================================================================
 * EXECUTE
 * ===================================================================================== */

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const db = loadDB();

  /* ================= START ================= */

  if (sub === "start") {
    const prize = interaction.options.getString("prize");
    const winners = interaction.options.getInteger("winners");
    const minutes = interaction.options.getInteger("minutes");
    const host = interaction.options.getUser("host") || interaction.user;

    const requireRole = interaction.options.getRole("require_role");
    const blockRole = interaction.options.getRole("block_role");
    const minAccountDays = interaction.options.getInteger("min_account_days");
    const minJoinDays = interaction.options.getInteger("min_join_days");

    const endAt = now() + minutes * 60_000;

    const preview = embedRunning({
      prize,
      winners,
      entries: 0,
      hostId: host.id,
      endAt,
      requireRole: requireRole?.id,
      blockRole: blockRole?.id,
      minAccountDays,
      minJoinDays,
    });

    const msg = await interaction.channel.send({ embeds: [preview] });
    await msg.react(CONFIG.emojis.enter);

    db.push({
      id: msg.id,
      guildId: interaction.guild.id,
      channelId: interaction.channel.id,
      messageId: msg.id,
      prize,
      winners,
      hostId: host.id,
      endAt,
      ended: false,
      requireRole: requireRole?.id || null,
      blockRole: blockRole?.id || null,
      minAccountDays: minAccountDays || null,
      minJoinDays: minJoinDays || null,
    });

    saveDB(db);

    return interaction.reply({ content: `${CONFIG.emojis.ok} Giveaway đã được tạo.`, ephemeral: true });
  }

  /* ================= END ================= */

  if (sub === "end") {
    const id = interaction.options.getString("message_id");
    const gw = db.find(g => g.messageId === id && !g.ended);

    if (!gw)
      return interaction.reply({ content: `${CONFIG.emojis.no} Giveaway không tồn tại hoặc đã kết thúc.`, ephemeral: true });

    gw.endAt = now();
    saveDB(db);
    return interaction.reply({ content: `${CONFIG.emojis.warn} Giveaway sẽ kết thúc ngay.`, ephemeral: true });
  }

  /* ================= REROLL ================= */

  if (sub === "reroll") {
    const id = interaction.options.getString("message_id");
    const gw = db.find(g => g.messageId === id && g.ended);

    if (!gw)
      return interaction.reply({ content: `${CONFIG.emojis.no} Giveaway chưa kết thúc.`, ephemeral: true });

    return interaction.reply({ content: `${CONFIG.emojis.ok} Giveaway sẽ được reroll trong lần tick tiếp theo.`, ephemeral: true });
  }

  /* ================= LIST ================= */

  if (sub === "list") {
    const running = db.filter(g => !g.ended && g.guildId === interaction.guild.id);

    if (!running.length)
      return interaction.reply({ content: `${CONFIG.emojis.list} Không có giveaway đang chạy.`, ephemeral: true });

    const embed = new EmbedBuilder()
      .setColor(CONFIG.colors.info)
      .setTitle(`${CONFIG.emojis.list} GIVEAWAY ĐANG CHẠY`)
      .setDescription(
        running.map((g, i) =>
          `**${i + 1}.** ${CONFIG.emojis.gift} ${g.prize}\n` +
          `⏰ ${rel(g.endAt)} | 🆔 \`${g.messageId}\`\n`
        ).join("\n")
      )
      .setFooter({ text: CONFIG.footer });

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

/* =======================================================================================
 * AUTO SCHEDULER
 * ===================================================================================== */

let started = false;

export function initGiveawaySystem(client) {
  if (started) return;
  started = true;

  console.log("[GIVEAWAY] Scheduler running...");

  setInterval(async () => {
    const db = loadDB();

    for (const gw of db) {
      if (gw.ended || now() < gw.endAt) continue;

      gw.ended = true;

      try {
        const guild = await client.guilds.fetch(gw.guildId);
        const channel = await guild.channels.fetch(gw.channelId);
        const msg = await channel.messages.fetch(gw.messageId);

        const reaction = msg.reactions.cache.get(CONFIG.emojis.enter);
        const users = reaction ? (await reaction.users.fetch()).filter(u => !u.bot) : new Map();

        const members = [];

        for (const u of users.values()) {
          const m = await guild.members.fetch(u.id).catch(() => null);
          if (!m) continue;

          if (gw.requireRole && !m.roles.cache.has(gw.requireRole)) continue;
          if (gw.blockRole && m.roles.cache.has(gw.blockRole)) continue;

          if (gw.minAccountDays) {
            const age = days(now() - u.createdTimestamp);
            if (age < gw.minAccountDays) continue;
          }

          if (gw.minJoinDays) {
            const joined = days(now() - m.joinedTimestamp);
            if (joined < gw.minJoinDays) continue;
          }

          members.push(u);
        }

        const winners = pick(members, Math.min(gw.winners, members.length));
        const winnersText = winners.length
          ? winners.map(u => `<@${u.id}>`).join(", ")
          : "Không có ai đủ điều kiện 😢";

        const embed = embedEnded(gw, winnersText);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel("Đi đến Giveaway")
            .setEmoji(CONFIG.emojis.link)
            .setURL(msg.url)
        );

        await msg.edit({ embeds: [embed], components: [row] });

        await channel.send(
          `${CONFIG.emojis.end} **Giveaway đã kết thúc!**\n` +
          `${CONFIG.emojis.crown} ${winnersText}\n` +
          `${CONFIG.emojis.gift} Phần thưởng: **${gw.prize}**`
        );

        const log = {
          id: gw.messageId,
          prize: gw.prize,
          winners: winners.map(w => ({ id: w.id, tag: w.tag })),
          participants: members.map(m => m.id),
          endedAt: new Date().toISOString(),
        };

        fs.writeFileSync(
          path.join(CONFIG.logDir, `${gw.messageId}.json`),
          JSON.stringify(log, null, 2)
        );
      } catch (e) {
        console.error("[GIVEAWAY ERROR]", e);
      }
    }

    saveDB(db);
  }, CONFIG.tickRate);
}

/* =======================================================================================
 * EXPORT
 * ===================================================================================== */

export default {
  data,
  execute,
  initGiveawaySystem,
};
