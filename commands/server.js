import {
  SlashCommandBuilder,
  EmbedBuilder,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildVerificationLevel,
} from "discord.js";

/* =====================================================
   /SERVER — OPS PANEL PRO
===================================================== */

export const data = new SlashCommandBuilder()
  .setName("server")
  .setDescription("OPS Panel cho máy chủ")
  .addSubcommand(sub =>
    sub
      .setName("info")
      .setDescription("Bảng điều khiển thông tin server (multi-page, pro)")
  )
  .setDMPermission(false);

/* =====================================================
   UTILS
===================================================== */

function verification(level) {
  return {
    [GuildVerificationLevel.None]: "Không",
    [GuildVerificationLevel.Low]: "Thấp",
    [GuildVerificationLevel.Medium]: "Trung bình",
    [GuildVerificationLevel.High]: "Cao",
    [GuildVerificationLevel.VeryHigh]: "Rất cao",
  }[level] || "Không rõ";
}

function footer(client, page) {
  return {
    text: `Nejuki Bot • Server OPS • Page ${page}/4`,
    iconURL: client.user.displayAvatarURL(),
  };
}

/* =====================================================
   PAGES
===================================================== */

function pageOverview(g, owner, client) {
  return new EmbedBuilder()
    .setColor(0x8b5cf6)
    .setAuthor({
      name: g.name,
      iconURL: g.iconURL({ size: 256, extension: "png" }),
    })
    .setThumbnail(g.iconURL({ size: 256, extension: "png" }))
    .setImage(g.bannerURL({ size: 1024, extension: "png" }))
    .setTitle("📊 TỔNG QUAN MÁY CHỦ")
    .addFields(
      { name: "🆔 Server ID", value: `\`${g.id}\``, inline: true },
      { name: "👑 Owner", value: owner ? `<@${owner.id}>` : "Không rõ", inline: true },
      {
        name: "📅 Ngày tạo",
        value: `<t:${Math.floor(g.createdTimestamp / 1000)}:F>`,
        inline: false,
      }
    )
    .setFooter(footer(client, 1))
    .setTimestamp();
}

function pageMembers(g, client) {
  const members = g.memberCount;
  const bots = g.members.cache.filter(m => m.user.bot).size;
  const ch = g.channels.cache;

  return new EmbedBuilder()
    .setColor(0x22c55e)
    .setTitle("👥 MEMBERS & CHANNELS")
    .setThumbnail(g.iconURL({ size: 256 }))
    .addFields(
      {
        name: "👥 Members",
        value:
          `Tổng: **${members}**\n` +
          `🧍 Người: **${members - bots}**\n` +
          `🤖 Bot: **${bots}**`,
        inline: true,
      },
      {
        name: "💬 Channels",
        value:
          `Text: **${ch.filter(c => c.type === ChannelType.GuildText).size}**\n` +
          `Voice: **${ch.filter(c => c.type === ChannelType.GuildVoice).size}**\n` +
          `Forum: **${ch.filter(c => c.type === ChannelType.GuildForum).size}**\n` +
          `Stage: **${ch.filter(c => c.type === ChannelType.GuildStageVoice).size}**`,
        inline: true,
      },
      {
        name: "🎭 Roles",
        value: `**${g.roles.cache.size}**`,
        inline: true,
      },
      {
        name: "😀 Emoji / Sticker",
        value:
          `Emoji: **${g.emojis.cache.size}**\n` +
          `Sticker: **${g.stickers.cache.size}**`,
        inline: true,
      }
    )
    .setFooter(footer(client, 2))
    .setTimestamp();
}

function pageSecurity(g, client) {
  return new EmbedBuilder()
    .setColor(0xef4444)
    .setTitle("🛡 SECURITY & SYSTEM")
    .setThumbnail(g.iconURL({ size: 256 }))
    .addFields(
      {
        name: "🔐 Verification",
        value: `**${verification(g.verificationLevel)}**`,
        inline: true,
      },
      {
        name: "🔑 MFA",
        value: g.mfaLevel === 1 ? "Bật" : "Tắt",
        inline: true,
      },
      {
        name: "🚨 NSFW Level",
        value: `${g.nsfwLevel}`,
        inline: true,
      },
      {
        name: "🧠 Shard",
        value: client.shard?.ids?.join(", ") || "N/A",
        inline: true,
      }
    )
    .setFooter(footer(client, 3))
    .setTimestamp();
}

function pageBoost(g, client) {
  const features =
    g.features.length > 0
      ? g.features.map(f => `\`${f}\``).slice(0, 12).join(", ")
      : "Không có";

  return new EmbedBuilder()
    .setColor(0xf59e0b)
    .setTitle("🚀 BOOST & FEATURES")
    .setThumbnail(g.iconURL({ size: 256 }))
    .addFields(
      {
        name: "🚀 Boost",
        value:
          `Level: **${g.premiumTier}**\n` +
          `Boosts: **${g.premiumSubscriptionCount || 0}**`,
        inline: true,
      },
      {
        name: "⚙️ Server Features",
        value: features,
        inline: false,
      }
    )
    .setFooter(footer(client, 4))
    .setTimestamp();
}

/* =====================================================
   BUTTONS
===================================================== */

function controls(page) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("srv_prev")
      .setEmoji("⬅️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 1),

    new ButtonBuilder()
      .setCustomId("srv_next")
      .setEmoji("➡️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 4)
  );
}

/* =====================================================
   EXECUTE
===================================================== */

export async function execute(interaction, client) {
  if (interaction.options.getSubcommand() !== "info") return;

  const g = interaction.guild;
  const owner = await g.fetchOwner().catch(() => null);

  const pages = [
    () => pageOverview(g, owner, client),
    () => pageMembers(g, client),
    () => pageSecurity(g, client),
    () => pageBoost(g, client),
  ];

  let page = 1;

  const msg = await interaction.reply({
    embeds: [pages[0]()],
    components: [controls(page)],
    fetchReply: true,
  });

  const collector = msg.createMessageComponentCollector({
    time: 120_000,
    filter: i => i.user.id === interaction.user.id,
  });

  collector.on("collect", async i => {
    if (i.customId === "srv_next" && page < 4) page++;
    if (i.customId === "srv_prev" && page > 1) page--;

    await i.update({
      embeds: [pages[page - 1]()],
      components: [controls(page)],
    });
  });

  collector.on("end", async () => {
    try {
      await msg.edit({ components: [] });
    } catch {}
  });
}

/* =====================================================
   EXPORT
===================================================== */

export default { data, execute };
