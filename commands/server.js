import {
  SlashCommandBuilder,
  EmbedBuilder,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildVerificationLevel,
  PermissionFlagsBits,
  GuildNSFWLevel,
} from "discord.js";

/* =====================================================================================
   OPS DASHBOARD — CONFIG
===================================================================================== */

const OPS = {
  TOTAL_PAGES: 6,
  COLLECTOR_TIME: 3 * 60 * 1000,
  AUTO_REFRESH: true,
  REFRESH_INTERVAL: 12_000,
};

const BTN = {
  PREV: "ops_prev",
  NEXT: "ops_next",
};

const COLORS = {
  OVERVIEW: 0x6366f1,
  MEMBERS: 0x22c55e,
  CHANNELS: 0x06b6d4,
  SECURITY: 0xef4444,
  BOOST: 0xf59e0b,
  SYSTEM: 0xa855f7,
};

/* =====================================================================================
   SLASH COMMAND
===================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("server")
  .setDescription("📊 OPS Dashboard — hệ thống giám sát server")
  .addSubcommand(sub =>
    sub.setName("info").setDescription("Mở bảng điều khiển OPS server")
  )
  .setDMPermission(false);

/* =====================================================================================
   STATE MANAGER
===================================================================================== */

class OpsState {
  constructor({ interaction, client, guild, owner }) {
    this.client = client;
    this.interaction = interaction;
    this.guild = guild;
    this.owner = owner;

    this.page = 1;
    this.message = null;
    this.collector = null;
    this.refreshTimer = null;
  }

  async refresh() {
    try {
      this.guild = await this.client.guilds.fetch(this.guild.id, {
        withCounts: true,
      });
    } catch (_) {}
  }

  destroy() {
    if (this.collector) this.collector.stop();
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }
}

/* =====================================================================================
   UTILS
===================================================================================== */

function verifyLabel(level) {
  return (
    {
      [GuildVerificationLevel.None]: "None",
      [GuildVerificationLevel.Low]: "Low",
      [GuildVerificationLevel.Medium]: "Medium",
      [GuildVerificationLevel.High]: "High",
      [GuildVerificationLevel.VeryHigh]: "Very High",
    }[level] || "Unknown"
  );
}

function nsfwLabel(level) {
  return (
    {
      [GuildNSFWLevel.Default]: "Default",
      [GuildNSFWLevel.Explicit]: "Explicit",
      [GuildNSFWLevel.Safe]: "Safe",
      [GuildNSFWLevel.AgeRestricted]: "Age Restricted",
    }[level] || "Unknown"
  );
}

function icon(g, size = 256) {
  return g.iconURL({ size, extension: "png" });
}
function banner(g, size = 1024) {
  return g.bannerURL({ size, extension: "png" });
}
function splash(g, size = 1024) {
  return g.splashURL({ size, extension: "png" });
}

function footer(client, page) {
  return {
    text: `Nejuki OPS Dashboard • Page ${page}/${OPS.TOTAL_PAGES}`,
    iconURL: client.user.displayAvatarURL(),
  };
}

/* =====================================================================================
   PAGE BUILDERS
===================================================================================== */

function pageOverview(s) {
  const g = s.guild;

  return new EmbedBuilder()
    .setColor(COLORS.OVERVIEW)
    .setAuthor({ name: g.name, iconURL: icon(g) })
    .setTitle("📌 SERVER OVERVIEW")
    .setThumbnail(icon(g))
    .setImage(banner(g) || splash(g))
    .addFields(
      { name: "🆔 ID", value: `\`${g.id}\``, inline: true },
      { name: "👑 Owner", value: s.owner ? `<@${s.owner.id}>` : "Unknown", inline: true },
      { name: "🌍 Locale", value: g.preferredLocale || "N/A", inline: true },
      { name: "📆 Created", value: `<t:${Math.floor(g.createdTimestamp / 1000)}:F>` },
      { name: "📝 Description", value: g.description || "Không có" }
    )
    .setFooter(footer(s.client, 1))
    .setTimestamp();
}

function pageMembers(s) {
  const g = s.guild;
  const bots = g.members.cache.filter(m => m.user.bot).size;

  return new EmbedBuilder()
    .setColor(COLORS.MEMBERS)
    .setTitle("👥 MEMBER ANALYTICS")
    .setThumbnail(icon(g))
    .addFields(
      {
        name: "👥 Population",
        value:
          `Total: **${g.memberCount}**\n` +
          `Humans: **${g.memberCount - bots}**\n` +
          `Bots: **${bots}**`,
        inline: true,
      },
      {
        name: "🟢 Presence",
        value:
          `Online: **${g.members.cache.filter(m => m.presence?.status === "online").size}**\n` +
          `Idle: **${g.members.cache.filter(m => m.presence?.status === "idle").size}**\n` +
          `DND: **${g.members.cache.filter(m => m.presence?.status === "dnd").size}**`,
        inline: true,
      },
      {
        name: "🆕 Recent Joins",
        value: g.members.cache
          .sort((a, b) => b.joinedTimestamp - a.joinedTimestamp)
          .first(5)
          .map(m => `• ${m.user.tag}`)
          .join("\n") || "N/A",
        inline: false,
      }
    )
    .setFooter(footer(s.client, 2))
    .setTimestamp();
}

function pageChannels(s) {
  const g = s.guild;
  const ch = g.channels.cache;

  const count = t => ch.filter(c => c.type === t).size;

  return new EmbedBuilder()
    .setColor(COLORS.CHANNELS)
    .setTitle("📡 CHANNEL STRUCTURE")
    .setThumbnail(icon(g))
    .addFields(
      {
        name: "Text Channels",
        value: `**${count(ChannelType.GuildText)}**`,
        inline: true,
      },
      {
        name: "Voice Channels",
        value: `**${count(ChannelType.GuildVoice)}**`,
        inline: true,
      },
      {
        name: "Forum Channels",
        value: `**${count(ChannelType.GuildForum)}**`,
        inline: true,
      },
      {
        name: "Categories",
        value: `**${count(ChannelType.GuildCategory)}**`,
        inline: true,
      },
      {
        name: "Locked Channels",
        value: `**${ch.filter(c => !c.permissionsFor(g.roles.everyone)?.has(PermissionFlagsBits.ViewChannel)).size}**`,
        inline: true,
      }
    )
    .setFooter(footer(s.client, 3))
    .setTimestamp();
}

function pageSecurity(s) {
  const g = s.guild;

  return new EmbedBuilder()
    .setColor(COLORS.SECURITY)
    .setTitle("🛡 SECURITY & MODERATION")
    .setThumbnail(icon(g))
    .addFields(
      { name: "Verification", value: verifyLabel(g.verificationLevel), inline: true },
      { name: "NSFW Level", value: nsfwLabel(g.nsfwLevel), inline: true },
      { name: "MFA", value: g.mfaLevel ? "Enabled" : "Disabled", inline: true },
      { name: "Content Filter", value: g.explicitContentFilter.toString(), inline: true },
      { name: "Rules Channel", value: g.rulesChannel ? `<#${g.rulesChannel.id}>` : "None", inline: true },
      { name: "System Channel", value: g.systemChannel ? `<#${g.systemChannel.id}>` : "None", inline: true }
    )
    .setFooter(footer(s.client, 4))
    .setTimestamp();
}

function pageBoost(s) {
  const g = s.guild;

  return new EmbedBuilder()
    .setColor(COLORS.BOOST)
    .setTitle("🚀 BOOST & FEATURES")
    .setThumbnail(icon(g))
    .addFields(
      {
        name: "Boost Status",
        value:
          `Tier: **${g.premiumTier}**\n` +
          `Boosts: **${g.premiumSubscriptionCount || 0}**`,
        inline: true,
      },
      {
        name: "Vanity URL",
        value: g.vanityURLCode ? `discord.gg/${g.vanityURLCode}` : "None",
        inline: true,
      },
      {
        name: "Enabled Features",
        value:
          g.features.length > 0
            ? g.features.map(f => `\`${f}\``).slice(0, 20).join(", ")
            : "None",
        inline: false,
      }
    )
    .setFooter(footer(s.client, 5))
    .setTimestamp();
}

function pageSystem(s) {
  const mem = process.memoryUsage();
  const uptime = process.uptime();

  return new EmbedBuilder()
    .setColor(COLORS.SYSTEM)
    .setTitle("⚙️ BOT & SYSTEM")
    .addFields(
      {
        name: "🤖 Bot",
        value:
          `Ping: **${Math.round(s.client.ws.ping)}ms**\n` +
          `Shard: **${s.client.shard?.ids?.join(", ") || "0"}**`,
        inline: true,
      },
      {
        name: "🧠 Memory",
        value:
          `RSS: ${(mem.rss / 1024 / 1024).toFixed(1)} MB\n` +
          `Heap: ${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB`,
        inline: true,
      },
      {
        name: "⏱ Uptime",
        value: `<t:${Math.floor((Date.now() - uptime * 1000) / 1000)}:R>`,
        inline: false,
      }
    )
    .setFooter(footer(s.client, 6))
    .setTimestamp();
}

/* =====================================================================================
   UI
===================================================================================== */

function controls(page) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(BTN.PREV)
      .setEmoji("⬅️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page <= 1),

    new ButtonBuilder()
      .setCustomId(BTN.NEXT)
      .setEmoji("➡️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= OPS.TOTAL_PAGES)
  );
}

function render(state) {
  const pages = [
    pageOverview,
    pageMembers,
    pageChannels,
    pageSecurity,
    pageBoost,
    pageSystem,
  ];
  return pages[state.page - 1](state);
}

/* =====================================================================================
   EXECUTOR
===================================================================================== */

export async function execute(interaction, client) {
  if (interaction.options.getSubcommand() !== "info") return;

  const guild = interaction.guild;
  if (!guild) return interaction.reply({ content: "❌ Server only.", ephemeral: true });

  await interaction.deferReply();

  const owner = await guild.fetchOwner().catch(() => null);

  const state = new OpsState({ interaction, client, guild, owner });

  state.message = await interaction.editReply({
    embeds: [render(state)],
    components: [controls(state.page)],
  });

  if (OPS.AUTO_REFRESH) {
    state.refreshTimer = setInterval(async () => {
      await state.refresh();
      try {
        await state.message.edit({
          embeds: [render(state)],
          components: [controls(state.page)],
        });
      } catch {}
    }, OPS.REFRESH_INTERVAL);
  }

  state.collector = state.message.createMessageComponentCollector({
    time: OPS.COLLECTOR_TIME,
    filter: i => i.user.id === interaction.user.id,
  });

  state.collector.on("collect", async i => {
    if (i.customId === BTN.NEXT && state.page < OPS.TOTAL_PAGES) state.page++;
    if (i.customId === BTN.PREV && state.page > 1) state.page--;

    await state.refresh();

    await i.update({
      embeds: [render(state)],
      components: [controls(state.page)],
    });
  });

  state.collector.on("end", async () => {
    state.destroy();
    try {
      await state.message.edit({ components: [] });
    } catch {}
  });
}

export default { data, execute };
