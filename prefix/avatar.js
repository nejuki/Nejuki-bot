/******************************************************************************************
 * NEJUKI PREFIX AVATAR SYSTEM — PRO EDITION
 * ========================================================================================
 * Features:
 *  - nej!av | nej!ava | nej!avatar
 *  - Avatar Global / Server
 *  - Banner Global / Server
 *  - Zoom (Open original)
 *  - Download button
 *  - Image info (type / size)
 *  - Cache system (faster load)
 *  - Safe interaction (no crash)
 ******************************************************************************************/

import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from "discord.js";

/* =======================================================================================
 * CACHE SYSTEM
 * ===================================================================================== */

const CACHE = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function cacheFetch(key, fn) {
  const data = CACHE.get(key);
  if (data && Date.now() - data.time < CACHE_TTL) return data.value;
  const value = await fn();
  CACHE.set(key, { value, time: Date.now() });
  return value;
}

/* =======================================================================================
 * UTILITIES
 * ===================================================================================== */

function getImageType(url) {
  if (!url) return "N/A";
  if (url.includes(".gif")) return "GIF";
  if (url.includes(".png")) return "PNG";
  if (url.includes(".jpg") || url.includes(".jpeg")) return "JPG";
  return "Unknown";
}

function buildInfoBlock(url, source) {
  if (!url) return "❌ Không có ảnh.";
  return [
    `🖼 **Nguồn:** ${source}`,
    `📦 **Loại:** ${getImageType(url)}`,
    `📐 **Size:** 4096px`,
    `🔗 **Link:** [Open](${url})`
  ].join("\n");
}

function buildEmbed(title, img, info, author) {
  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(title)
    .setDescription(info)
    .setImage(img)
    .setFooter({
      text: `Yêu cầu bởi ${author.tag}`
    })
    .setTimestamp();
}

function buildButtons(state) {
  const rows = [];

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("ga")
        .setLabel("Avatar Global")
        .setStyle(
          state === "ga"
            ? ButtonStyle.Primary
            : ButtonStyle.Secondary
        ),

      new ButtonBuilder()
        .setCustomId("sa")
        .setLabel("Avatar Server")
        .setStyle(
          state === "sa"
            ? ButtonStyle.Primary
            : ButtonStyle.Secondary
        )
        .setDisabled(!state.hasServerAvatar),

      new ButtonBuilder()
        .setCustomId("gb")
        .setLabel("Banner Global")
        .setStyle(
          state === "gb"
            ? ButtonStyle.Primary
            : ButtonStyle.Secondary
        )
        .setDisabled(!state.hasGlobalBanner),

      new ButtonBuilder()
        .setCustomId("sb")
        .setLabel("Banner Server")
        .setStyle(
          state === "sb"
            ? ButtonStyle.Primary
            : ButtonStyle.Secondary
        )
        .setDisabled(!state.hasServerBanner)
    )
  );

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel("🔍 Open Original")
        .setStyle(ButtonStyle.Link)
        .setURL(state.currentUrl || "https://discord.com"),

      new ButtonBuilder()
        .setLabel("📥 Download")
        .setStyle(ButtonStyle.Link)
        .setURL(state.currentUrl || "https://discord.com")
    )
  );

  return rows;
}

/* =======================================================================================
 * PREFIX COMMAND EXPORT
 * ===================================================================================== */

export default {
  name: "avatar",
  aliases: ["av", "ava"],

  async execute(client, message, args) {
    try {
      if (!message || !message.author || !message.channel)
        return;

      /* -------------------------------------------------- */
      /* USER RESOLVE                                       */
      /* -------------------------------------------------- */

      let user =
        message.mentions.users.first() ||
        (args[0]
          ? await client.users
              .fetch(args[0])
              .catch(() => null)
          : null) ||
        message.author;

      const member = message.guild
        ? await message.guild.members
            .fetch(user.id)
            .catch(() => null)
        : null;

      const fullUser = await client.users.fetch(user.id, {
        force: true
      });

      /* -------------------------------------------------- */
      /* IMAGE FETCH + CACHE                                */
      /* -------------------------------------------------- */

      const avatarGlobal = await cacheFetch(
        `ga_${user.id}`,
        async () =>
          user.displayAvatarURL({
            dynamic: true,
            size: 4096
          })
      );

      const avatarServer = member
        ? await cacheFetch(
            `sa_${user.id}`,
            async () =>
              member.avatarURL({
                dynamic: true,
                size: 4096
              })
          )
        : null;

      const bannerGlobal = await cacheFetch(
        `gb_${user.id}`,
        async () =>
          fullUser.bannerURL({
            dynamic: true,
            size: 4096
          })
      );

      const bannerServer = member?.bannerURL
        ? await cacheFetch(
            `sb_${user.id}`,
            async () =>
              member.bannerURL({
                dynamic: true,
                size: 4096
              })
          )
        : null;

      /* -------------------------------------------------- */
      /* INITIAL STATE                                      */
      /* -------------------------------------------------- */

      let state = {
        mode: "ga",
        currentUrl: avatarGlobal,
        hasServerAvatar: !!avatarServer,
        hasGlobalBanner: !!bannerGlobal,
        hasServerBanner: !!bannerServer
      };

      let embed = buildEmbed(
        `🖼 Avatar Global của ${user.tag}`,
        avatarGlobal,
        buildInfoBlock(avatarGlobal, "Avatar Global"),
        message.author
      );

      /* -------------------------------------------------- */
      /* SEND MESSAGE                                       */
      /* -------------------------------------------------- */

      const msg = await message.reply({
        embeds: [embed],
        components: buildButtons(state)
      });

      /* -------------------------------------------------- */
      /* BUTTON COLLECTOR                                   */
      /* -------------------------------------------------- */

      const collector =
        msg.createMessageComponentCollector({
          time: 120_000
        });

      collector.on("collect", async (i) => {
        if (i.user.id !== message.author.id) {
          return i.reply({
            content:
              "❌ Chỉ người dùng lệnh mới được điều khiển.",
            ephemeral: true
          });
        }

        if (i.customId === "ga") {
          state.mode = "ga";
          state.currentUrl = avatarGlobal;
          embed = buildEmbed(
            `🖼 Avatar Global của ${user.tag}`,
            avatarGlobal,
            buildInfoBlock(
              avatarGlobal,
              "Avatar Global"
            ),
            message.author
          );
        }

        if (i.customId === "sa" && avatarServer) {
          state.mode = "sa";
          state.currentUrl = avatarServer;
          embed = buildEmbed(
            `🖼 Avatar Server của ${user.tag}`,
            avatarServer,
            buildInfoBlock(
              avatarServer,
              "Avatar Server"
            ),
            message.author
          );
        }

        if (i.customId === "gb" && bannerGlobal) {
          state.mode = "gb";
          state.currentUrl = bannerGlobal;
          embed = buildEmbed(
            `🖼 Banner Global của ${user.tag}`,
            bannerGlobal,
            buildInfoBlock(
              bannerGlobal,
              "Banner Global"
            ),
            message.author
          );
        }

        if (i.customId === "sb" && bannerServer) {
          state.mode = "sb";
          state.currentUrl = bannerServer;
          embed = buildEmbed(
            `🖼 Banner Server của ${user.tag}`,
            bannerServer,
            buildInfoBlock(
              bannerServer,
              "Banner Server"
            ),
            message.author
          );
        }

        await i.update({
          embeds: [embed],
          components: buildButtons(state)
        });
      });

      collector.on("end", async () => {
        try {
          const disabled = buildButtons(state).map(
            (row) => {
              row.components.forEach((c) =>
                c.setDisabled(true)
              );
              return row;
            }
          );
          await msg.edit({ components: disabled });
        } catch {}
      });
    } catch (err) {
      console.error("[AVATAR PREFIX ERROR]", err);
      try {
        message.reply(
          "❌ Không thể hiển thị avatar/banner lúc này."
        );
      } catch {}
    }
  }
};
