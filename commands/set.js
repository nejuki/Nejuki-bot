/******************************************************************************************
 * /set channel ai — SET AI CHAT CHANNEL
 * Discord.js v14 — OpenAI
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} from "discord.js";
import fs from "fs";

/* ===================================================================================== */

const DB_PATH = "./src/database/aiChannel.json";

/* ===================================================================================== */

function loadDB() {
  if (!fs.existsSync(DB_PATH)) return {};
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

/* ===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("set")
  .setDescription("⚙️ Cấu hình hệ thống")

  .addSubcommand(s =>
    s.setName("channel")
      .setDescription("Set kênh hệ thống")

      .addStringOption(o =>
        o.setName("type")
          .setDescription("Loại hệ thống")
          .addChoices({ name: "AI Chat", value: "ai" })
          .setRequired(true)
      )

      .addChannelOption(o =>
        o.setName("channel")
          .setDescription("Kênh sử dụng")
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)
      )
  )

  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/* ===================================================================================== */

export async function execute(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const type = interaction.options.getString("type");
  const channel = interaction.options.getChannel("channel");

  if (type !== "ai") return;

  const db = loadDB();

  db[interaction.guild.id] = {
    channelId: channel.id,
    setBy: interaction.user.id,
    setAt: Date.now(),
  };

  saveDB(db);

  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("🤖 AI Channel Configured")
    .setDescription("Bot sẽ chat bằng AI trong kênh này.")
    .addFields(
      { name: "Channel", value: `<#${channel.id}>`, inline: true },
      { name: "Admin", value: `<@${interaction.user.id}>`, inline: true }
    )
    .setTimestamp();

  return interaction.editReply({ embeds: [embed] });
}

export default { data, execute };
