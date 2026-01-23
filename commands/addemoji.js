/******************************************************************************************
 * /addemoji — BULK EMOJI IMPORT SYSTEM (ENTERPRISE)
 * Discord.js v14
 * Features:
 *  - Paste emojis directly (no file upload)
 *  - Progress embed with bar + ETA
 *  - Replace by name
 *  - Sync naming mode
 *  - Error report file
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  AttachmentBuilder,
} from "discord.js";
import fs from "fs";

/* ========================================================================================
 * CONFIG
 * ====================================================================================== */

const CONFIG = {
  MAX_EMOJI_PER_RUN: 250,
  RATE_DELAY: 1200, // ms (safe for emoji endpoint)
  EMBED_COLOR_INFO: 0x3498db,
  EMBED_COLOR_SUCCESS: 0x57f287,
  EMBED_COLOR_ERROR: 0xed4245,
};

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

const sleep = ms => new Promise(r => setTimeout(r, ms));

function estimateETA(start, done, total) {
  const elapsed = (Date.now() - start) / 1000;
  const rate = done / Math.max(elapsed, 1);
  return Math.ceil((total - done) / Math.max(rate, 0.1));
}

function progressBar(done, total, size = 14) {
  const filled = Math.round((done / total) * size);
  return "🟩".repeat(filled) + "⬛".repeat(size - filled);
}

/* Extract ONLY custom emojis */
function extractCustomEmojis(text) {
  return [...text.matchAll(/<(a?):(\w+):(\d+)>/g)].map(m => ({
    animated: !!m[1],
    name: m[2],
    id: m[3],
    url: `https://cdn.discordapp.com/emojis/${m[3]}.${
      m[1] ? "gif" : "png"
    }?quality=lossless`,
  }));
}

function buildProgressEmbed({ done, total, added, failed, eta }) {
  return new EmbedBuilder()
    .setColor(CONFIG.EMBED_COLOR_INFO)
    .setTitle("🚀 Import Emoji Đang Diễn Ra")
    .setDescription(
      `**Tiến trình:** ${done}/${total}\n` +
      `${progressBar(done, total)}\n\n` +
      `⏳ **ETA:** ${eta}s`
    )
    .addFields(
      { name: "✅ Added", value: String(added), inline: true },
      { name: "❌ Failed", value: String(failed), inline: true },
      { name: "📦 Total", value: String(total), inline: true },
    )
    .setTimestamp();
}

/* ========================================================================================
 * COMMAND DATA
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("addemoji")
  .setDescription("➕ Import nhiều emoji bằng cách dán trực tiếp (không cần file)")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageEmojisAndStickers)

  .addStringOption(o =>
    o
      .setName("emojis")
      .setDescription("Dán emoji custom vào đây (có thể nhiều emoji)")
      .setRequired(true)
  )

  .addBooleanOption(o =>
    o.setName("sync_name").setDescription("Đồng bộ tên theo format name_1, name_2...")
  )

  .addStringOption(o =>
    o.setName("name").setDescription("Tên gốc khi bật sync_name")
  )

  .addBooleanOption(o =>
    o.setName("replace").setDescription("Xóa emoji trùng tên trước khi thêm")
  );

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply();

  try {
    /* ================= OPTIONS ================= */

    const input = interaction.options.getString("emojis");
    const syncName = interaction.options.getBoolean("sync_name") ?? false;
    const baseName = interaction.options.getString("name") || "emoji";
    const replace = interaction.options.getBoolean("replace") ?? false;

    const guild = interaction.guild;

    /* ================= PARSE ================= */

    const emojis = extractCustomEmojis(input);

    if (!emojis.length) {
      return interaction.editReply("❌ Không tìm thấy emoji custom hợp lệ.");
    }

    if (emojis.length > CONFIG.MAX_EMOJI_PER_RUN) {
      return interaction.editReply(
        `❌ Mỗi lần chỉ import tối đa **${CONFIG.MAX_EMOJI_PER_RUN}** emoji.`
      );
    }

    const slotsLeft = guild.maximumEmojis - guild.emojis.cache.size;
    if (emojis.length > slotsLeft) {
      return interaction.editReply(
        `❌ Server chỉ còn **${slotsLeft}** slot emoji.`
      );
    }

    /* ================= INIT ================= */

    let added = 0;
    let failed = 0;
    const errors = [];
    const start = Date.now();

    await interaction.editReply({
      embeds: [
        buildProgressEmbed({
          done: 0,
          total: emojis.length,
          added: 0,
          failed: 0,
          eta: "...",
        }),
      ],
    });

    /* ================= PROCESS ================= */

    for (let i = 0; i < emojis.length; i++) {
      const e = emojis[i];
      const name = syncName ? `${baseName}_${i + 1}` : e.name;

      try {
        if (replace) {
          const old = guild.emojis.cache.find(x => x.name === name);
          if (old) await old.delete("Replace emoji by /addemoji");
        }

        await guild.emojis.create({
          attachment: e.url,
          name,
        });

        added++;
      } catch (err) {
        failed++;
        errors.push(`[${name}] ${err?.message || "Unknown error"}`);
      }

      if (i % 4 === 0 || i === emojis.length - 1) {
        const eta = estimateETA(start, i + 1, emojis.length);

        await interaction.editReply({
          embeds: [
            buildProgressEmbed({
              done: i + 1,
              total: emojis.length,
              added,
              failed,
              eta,
            }),
          ],
        });
      }

      await sleep(CONFIG.RATE_DELAY);
    }

    /* ================= ERROR FILE ================= */

    let files = [];

    if (errors.length) {
      const path = `emoji_errors_${Date.now()}.txt`;
      fs.writeFileSync(path, errors.join("\n"));
      files.push(new AttachmentBuilder(path));
      setTimeout(() => fs.existsSync(path) && fs.unlinkSync(path), 60_000);
    }

    /* ================= DONE ================= */

    const doneEmbed = new EmbedBuilder()
      .setColor(failed ? CONFIG.EMBED_COLOR_ERROR : CONFIG.EMBED_COLOR_SUCCESS)
      .setTitle("✅ Import Emoji Hoàn Tất")
      .setDescription(
        `🎉 Đã xử lý xong **${emojis.length}** emoji.\n\n` +
        `✅ **Added:** ${added}\n` +
        `❌ **Failed:** ${failed}`
      )
      .setFooter({
        text: `Requested by ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }),
      })
      .setTimestamp();

    await interaction.editReply({ embeds: [doneEmbed], files });

  } catch (err) {
    console.error("[ADD EMOJI ERROR]", err);

    await interaction.editReply(
      "❌ Có lỗi xảy ra trong quá trình import emoji."
    );
  }
}

export default { data, execute };
