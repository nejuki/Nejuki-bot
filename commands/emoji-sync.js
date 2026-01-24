/******************************************************************************************
 * /emoji-sync — ULTRA OPS CORE EMOJI NAME SYNC
 * Discord.js v14+
 *
 * FEATURES
 * • Progress bar ███░░ + %
 * • Accurate ETA
 * • Cancel Button
 * • Global Lock (1 sync at a time)
 * • Template vars {name} {i} {id}
 * • Preview mode
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";

/* ===================================================================================== */
/* GLOBAL LOCK */
/* ===================================================================================== */

let SYNC_LOCK = false;
let ACTIVE_JOB = null;

/* ===================================================================================== */
/* CONFIG */
/* ===================================================================================== */

const CONFIG = {
  DEFAULT_TEMPLATE: "nejuki_{name}",
  RATE_LIMIT_DELAY: 900,
  BAR_SIZE: 14,
  CLEAN_REGEX: /[^a-zA-Z0-9_]/g,
  MULTI_UNDERSCORE: /__+/g,
  COLOR_MAIN: 0x8b5cf6,
  COLOR_DONE: 0x22c55e,
};

/* ===================================================================================== */
/* UTILS */
/* ===================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

function cleanName(name) {
  return name
    .replace(CONFIG.CLEAN_REGEX, "_")
    .replace(CONFIG.MULTI_UNDERSCORE, "_")
    .toLowerCase()
    .replace(/^_+|_+$/g, "");
}

function applyTemplate(template, vars) {
  return template
    .replaceAll("{name}", vars.name)
    .replaceAll("{i}", String(vars.i))
    .replaceAll("{id}", vars.id);
}

function progressBar(done, total) {
  const percent = total === 0 ? 1 : done / total;
  const filled = Math.round(percent * CONFIG.BAR_SIZE);
  const empty = CONFIG.BAR_SIZE - filled;

  return {
    bar: "█".repeat(filled) + "░".repeat(empty),
    percent: Math.floor(percent * 100),
  };
}

function formatETA(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${r}s`;
}

function buildProgressEmbed({ total, done, start, user, cancelled }) {
  const elapsed = Date.now() - start;
  const avg = done > 0 ? elapsed / done : 0;
  const remaining = avg * (total - done);

  const { bar, percent } = progressBar(done, total);

  return new EmbedBuilder()
    .setColor(cancelled ? 0xef4444 : CONFIG.COLOR_MAIN)
    .setTitle(cancelled ? "⛔ EMOJI SYNC — CANCELLED" : "🔁 EMOJI SYNC — RUNNING")
    .setDescription(`\`${bar}\` **${percent}%**`)
    .addFields(
      { name: "📦 Total", value: String(total), inline: true },
      { name: "✅ Done", value: String(done), inline: true },
      { name: "⏳ ETA", value: formatETA(remaining), inline: true },
      { name: "👤 Operator", value: `<@${user.id}>`, inline: true }
    )
    .setTimestamp();
}

function buildDoneEmbed({ total, done, failed, user }) {
  return new EmbedBuilder()
    .setColor(CONFIG.COLOR_DONE)
    .setTitle("✅ EMOJI SYNC — COMPLETED")
    .addFields(
      { name: "📦 Total", value: String(total), inline: true },
      { name: "✅ Success", value: String(done), inline: true },
      { name: "❌ Failed", value: String(failed), inline: true },
      { name: "👤 Operator", value: `<@${user.id}>`, inline: true }
    )
    .setTimestamp();
}

/* ===================================================================================== */
/* COMMAND DATA */
/* ===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("emoji-sync")
  .setDescription("🔁 Đồng bộ tên emoji theo template")

  .addStringOption(o =>
    o.setName("template")
      .setDescription("Template: {name} {i} {id}")
  )

  .addBooleanOption(o =>
    o.setName("preview")
      .setDescription("Chỉ xem trước")
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageEmojisAndStickers);

/* ===================================================================================== */
/* EXECUTE */
/* ===================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;

  if (!guild.members.me.permissions.has(PermissionFlagsBits.ManageEmojisAndStickers)) {
    return interaction.editReply("❌ Bot không có quyền **Manage Emojis and Stickers**.");
  }

  /* ================= LOCK ================= */

  if (SYNC_LOCK) {
    return interaction.editReply(
      "⛔ Hiện đang có một tiến trình sync khác đang chạy. Vui lòng chờ hoàn tất."
    );
  }

  SYNC_LOCK = true;

  /* ================= OPTIONS ================= */

  const template =
    interaction.options.getString("template") || CONFIG.DEFAULT_TEMPLATE;

  const previewOnly = interaction.options.getBoolean("preview") ?? false;

  const emojis = [...guild.emojis.cache.values()];

  if (!emojis.length) {
    SYNC_LOCK = false;
    return interaction.editReply("⚠ Server không có emoji.");
  }

  /* ================= PLAN ================= */

  const used = new Map();
  const plan = [];

  let idx = 0;

  for (const emoji of emojis) {
    idx++;

    const base = cleanName(emoji.name);
    const idShort = emoji.id.slice(-5);

    let name = applyTemplate(template, {
      name: base,
      i: idx,
      id: idShort,
    });

    let c = used.get(name) || 0;
    c++;
    used.set(name, c);
    if (c > 1) name = `${name}_${c}`;

    if (name !== emoji.name) {
      plan.push({ emoji, next: name, old: emoji.name });
    }
  }

  if (!plan.length) {
    SYNC_LOCK = false;
    return interaction.editReply("✅ Tất cả emoji đã đúng chuẩn.");
  }

  /* ================= PREVIEW ================= */

  if (previewOnly) {
    SYNC_LOCK = false;

    const list = plan
      .slice(0, 25)
      .map(e => `:${e.old}: → :${e.next}:`)
      .join("\n");

    return interaction.editReply(
      `🔍 **PREVIEW (${plan.length})**\n\n${list}` +
        (plan.length > 25 ? `\n... +${plan.length - 25} emoji khác` : "")
    );
  }

  /* ================= UI ================= */

  let cancelled = false;

  const cancelBtn = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("emoji_sync_cancel")
      .setLabel("Cancel")
      .setStyle(ButtonStyle.Danger)
  );

  const start = Date.now();

  let done = 0;
  let failed = 0;

  const msg = await interaction.editReply({
    embeds: [
      buildProgressEmbed({
        total: plan.length,
        done: 0,
        start,
        user: interaction.user,
      }),
    ],
    components: [cancelBtn],
  });

  const collector = msg.createMessageComponentCollector({
    time: 30 * 60_000,
    filter: i => i.user.id === interaction.user.id,
  });

  collector.on("collect", async i => {
    if (i.customId === "emoji_sync_cancel") {
      cancelled = true;
      collector.stop("cancelled");

      await i.update({
        embeds: [
          buildProgressEmbed({
            total: plan.length,
            done,
            start,
            user: interaction.user,
            cancelled: true,
          }),
        ],
        components: [],
      });
    }
  });

  /* ================= EXECUTION ================= */

  for (let i = 0; i < plan.length; i++) {
    if (cancelled) break;

    const item = plan[i];

    try {
      await item.emoji.edit({ name: item.next });
      done++;
    } catch (err) {
      failed++;
      console.error("[EMOJI SYNC ERROR]", item.old, err?.message);
    }

    if (i % 3 === 0 || i === plan.length - 1) {
      await interaction.editReply({
        embeds: [
          buildProgressEmbed({
            total: plan.length,
            done,
            start,
            user: interaction.user,
          }),
        ],
      });
    }

    await sleep(CONFIG.RATE_LIMIT_DELAY);
  }

  collector.stop("done");

  SYNC_LOCK = false;

  if (!cancelled) {
    await interaction.editReply({
      embeds: [
        buildDoneEmbed({
          total: plan.length,
          done,
          failed,
          user: interaction.user,
        }),
      ],
      components: [],
    });
  }
}

/* ===================================================================================== */

export default { data, execute };
