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
   CONSTANTS
===================================================== */

const TOTAL_PAGES = 4;

const COLORS = {
  OVERVIEW: 0x8b5cf6,
  MEMBERS: 0x22c55e,
  SECURITY: 0xef4444,
  BOOST: 0xf59e0b,
};

const BUTTONS = {
  PREV: "srv_prev",
  NEXT: "srv_next",
};

/* =====================================================
   SLASH COMMAND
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

function getVerificationLabel(level) {
  const map = {
    [GuildVerificationLevel.None]: "Không",
    [GuildVerificationLevel.Low]: "Thấp",
    [GuildVerificationLevel.Medium]: "Trung bình",
    [GuildVerificationLevel.High]: "Cao",
    [GuildVerificationLevel.VeryHigh]: "Rất cao",
  };

  return map[level] ?? "Không rõ";
}

function buildFooter(client, page) {
  return {
    text: `Nejuki Bot • Server OPS • Page ${page}/${TOTAL_PAGES}`,
    iconURL: client.user.displayAvatarURL(),
  };
}

function safeIcon(guild, size = 256) {
  return guild.iconURL({ size, extension: "png" }) || null;
}

function safeBanner(guild, size = 1024) {
  return guild.bannerURL({ size, extension: "png" }) || null;
}

/* =====================================================
   EMBED PAGES
===================================================== */

function buildOverviewPage(guild, owner, client) {
  return new EmbedBuilder()
    .setColor(COLORS.OVERVIEW)
    .setAuthor({
      name: guild.name,
      iconURL: safeIcon(guild),
    })
    .setThumbnail(safeIcon(guild))
    .setImage(safeBanner(guild))
    .setTitle("📊 TỔNG QUAN MÁY CHỦ")
    .addFields(
      { name: "🆔 Server ID", value: `\`${guild.id}\``, inline: true },
      {
        name: "👑 Owner",
        value: owner ? `<@${owner.id}>` : "Không rõ",
        inline: true,
      },
      {
        name: "📅 Ngày tạo",
        value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`,
        inline: false,
      }
    )
    .setFooter(buildFooter(client, 1))
    .setTimestamp();
}

function buildMembersPage(guild, client) {
  const members = guild.memberCount;
  const bots = guild.members.cache.filter(m => m.user.bot).size;
  const channels = guild.channels.cache;

  const count = type => channels.filter(c => c.type === type).size;

  return new EmbedBuilder()
    .setColor(COLORS.MEMBERS)
    .setTitle("👥 MEMBERS & CHANNELS")
    .setThumbnail(safeIcon(guild))
    .addFields(
      {
        name: "👥 Thành viên",
        value:
          `Tổng: **${members}**\n` +
          `🧍 Người: **${members - bots}**\n` +
          `🤖 Bot: **${bots}**`,
        inline: true,
      },
      {
        name: "💬 Kênh",
        value:
          `Text: **${count(ChannelType.GuildText)}**\n` +
          `Voice: **${count(ChannelType.GuildVoice)}**\n` +
          `Forum: **${count(ChannelType.GuildForum)}**\n` +
          `Stage: **${count(ChannelType.GuildStageVoice)}**`,
        inline: true,
      },
      {
        name: "🎭 Roles",
        value: `**${guild.roles.cache.size}**`,
        inline: true,
      },
      {
        name: "😀 Emoji / Sticker",
        value:
          `Emoji: **${guild.emojis.cache.size}**\n` +
          `Sticker: **${guild.stickers.cache.size}**`,
        inline: true,
      }
    )
    .setFooter(buildFooter(client, 2))
    .setTimestamp();
}

function buildSecurityPage(guild, client) {
  return new EmbedBuilder()
    .setColor(COLORS.SECURITY)
    .setTitle("🛡 SECURITY & SYSTEM")
    .setThumbnail(safeIcon(guild))
    .addFields(
      {
        name: "🔐 Verification",
        value: `**${getVerificationLabel(guild.verificationLevel)}**`,
        inline: true,
      },
      {
        name: "🔑 MFA",
        value: guild.mfaLevel === 1 ? "Bật" : "Tắt",
        inline: true,
      },
      {
        name: "🚨 NSFW Level",
        value: `${guild.nsfwLevel}`,
        inline: true,
      },
      {
        name: "🧠 Shard",
        value: client.shard?.ids?.join(", ") || "N/A",
        inline: true,
      }
    )
    .setFooter(buildFooter(client, 3))
    .setTimestamp();
}

function buildBoostPage(guild, client) {
  const features =
    guild.features.length > 0
      ? guild.features.map(f => `\`${f}\``).slice(0, 12).join(", ")
      : "Không có";

  return new EmbedBuilder()
    .setColor(COLORS.BOOST)
    .setTitle("🚀 BOOST & FEATURES")
    .setThumbnail(safeIcon(guild))
    .addFields(
      {
        name: "🚀 Boost",
        value:
          `Level: **${guild.premiumTier}**\n` +
          `Boosts: **${guild.premiumSubscriptionCount || 0}**`,
        inline: true,
      },
      {
        name: "⚙️ Server Features",
        value: features,
        inline: false,
      }
    )
    .setFooter(buildFooter(client, 4))
    .setTimestamp();
}

/* =====================================================
   BUTTON CONTROLS
===================================================== */

function buildControls(page) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(BUTTONS.PREV)
      .setEmoji("⬅️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page <= 1),

    new ButtonBuilder()
      .setCustomId(BUTTONS.NEXT)
      .setEmoji("➡️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= TOTAL_PAGES)
  );
}

/* =====================================================
   EXECUTE
===================================================== */

export async function execute(interaction, client) {
  if (interaction.options.getSubcommand() !== "info") return;

  const guild = interaction.guild;
  const owner = await guild.fetchOwner().catch(() => null);

  const pages = [
    () => buildOverviewPage(guild, owner, client),
    () => buildMembersPage(guild, client),
    () => buildSecurityPage(guild, client),
    () => buildBoostPage(guild, client),
  ];

  let currentPage = 1;

  const message = await interaction.reply({
    embeds: [pages[0]()],
    components: [buildControls(currentPage)],
    fetchReply: true,
  });

  const collector = message.createMessageComponentCollector({
    time: 120_000,
    filter: i => i.user.id === interaction.user.id,
  });

  collector.on("collect", async i => {
    switch (i.customId) {
      case BUTTONS.NEXT:
        if (currentPage < TOTAL_PAGES) currentPage++;
        break;
      case BUTTONS.PREV:
        if (currentPage > 1) currentPage--;
        break;
    }

    await i.update({
      embeds: [pages[currentPage - 1]()],
      components: [buildControls(currentPage)],
    });
  });

  collector.on("end", async () => {
    try {
      await message.edit({ components: [] });
    } catch (err) {
      // message deleted / missing permissions
    }
  });
}

/* =====================================================
   EXPORT
===================================================== */

export default { data, execute };
