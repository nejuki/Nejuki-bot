/******************************************************************************************
 * ADD EMOJI — NO FILE IMPORT SYSTEM
 * Discord.js v14
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  AttachmentBuilder
} from "discord.js";
import fs from "fs";

/* ========================================================================================
 * CONFIG
 * ====================================================================================== */

const MAX_EMOJI = 250;
const RATE_DELAY = 1200; // ms

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function estimateETA(start, done, total) {
  const elapsed = (Date.now() - start) / 1000;
  const rate = done / Math.max(elapsed, 1);
  return Math.round((total - done) / Math.max(rate, 0.1));
}

/* Parse emojis from text (unicode + custom) */
function extractEmojis(text) {
  const custom = [...text.matchAll(/<(a?):(\w+):(\d+)>/g)].map(m => ({
    animated: !!m[1],
    name: m[2],
    id: m[3],
    url: `https://cdn.discordapp.com/emojis/${m[3]}.${
      m[1] ? "gif" : "png"
    }?quality=lossless`
  }));

  return custom;
}

/* ========================================================================================
 * SLASH COMMAND
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("addemoji")
  .setDescription("Add emoji bằng cách dán emoji trực tiếp (không cần file)")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageEmojisAndStickers)

  .addStringOption(o =>
    o
      .setName("emojis")
      .setDescription("Dán emoji vào đây (có thể nhiều emoji)")
      .setRequired(true)
  )

  .addBooleanOption(o =>
    o.setName("sync_name").setDescription("Đồng bộ toàn bộ tên emoji")
  )

  .addStringOption(o =>
    o.setName("name").setDescription("Tên emoji dùng chung khi sync")
  )

  .addBooleanOption(o =>
    o.setName("replace").setDescription("Xóa emoji trùng tên")
  );

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply();

  const input = interaction.options.getString("emojis");
  const syncName = interaction.options.getBoolean("sync_name") ?? false;
  const baseName = interaction.options.getString("name") || "emoji";
  const replace = interaction.options.getBoolean("replace") ?? false;

  const guild = interaction.guild;

  const emojis = extractEmojis(input);

  if (!emojis.length) {
    return interaction.editReply("❌ Không tìm thấy emoji custom hợp lệ.");
  }

  if (emojis.length > MAX_EMOJI) {
    return interaction.editReply(`❌ Tối đa ${MAX_EMOJI} emoji mỗi lần.`);
  }

  const slotsLeft = guild.maximumEmojis - guild.emojis.cache.size;
  if (emojis.length > slotsLeft) {
    return interaction.editReply(
      `❌ Server chỉ còn ${slotsLeft} slot emoji.`
    );
  }

  /* ================= EMBED INIT ================= */

  let added = 0;
  let failed = 0;
  const errors = [];
  const start = Date.now();

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle("🚀 Đang import Emoji...")
    .setDescription("Bắt đầu xử lý...")
    .addFields(
      { name: "✅ Added", value: "0", inline: true },
      { name: "❌ Failed", value: "0", inline: true },
      { name: "⏳ ETA", value: "...", inline: true }
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  /* ================= PROCESS ================= */

  for (let i = 0; i < emojis.length; i++) {
    const e = emojis[i];
    const name = syncName ? `${baseName}_${i + 1}` : e.name;

    try {
      if (replace) {
        const old = guild.emojis.cache.find(x => x.name === name);
        if (old) await old.delete("Replace emoji");
      }

      await guild.emojis.create({
        attachment: e.url,
        name
      });

      added++;
    } catch (err) {
      failed++;
      errors.push(`[${name}] ${err.message}`);
    }

    if (i % 5 === 0 || i === emojis.length - 1) {
      const eta = estimateETA(start, i + 1, emojis.length);

      embed.data.fields[0].value = String(added);
      embed.data.fields[1].value = String(failed);
      embed.data.fields[2].value = `${eta}s`;

      embed.setDescription(`📦 ${i + 1}/${emojis.length} emoji`);

      await interaction.editReply({ embeds: [embed] });
    }

    await sleep(RATE_DELAY);
  }

  /* ================= ERROR FILE ================= */

  let files = [];
  if (errors.length) {
    fs.writeFileSync("emoji_errors.txt", errors.join("\n"));
    files.push(new AttachmentBuilder("emoji_errors.txt"));
  }

  /* ================= DONE ================= */

  const done = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("✅ Import Emoji Hoàn Tất")
    .addFields(
      { name: "Added", value: String(added), inline: true },
      { name: "Failed", value: String(failed), inline: true }
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [done], files });

  if (fs.existsSync("emoji_errors.txt")) fs.unlinkSync("emoji_errors.txt");
}

export default { data, execute };
