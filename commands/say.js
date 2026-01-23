/******************************************************************************************
 * /say — ADMIN ANNOUNCEMENT SYSTEM (ENTERPRISE)
 * Discord.js v14
 * Style: safe, scalable, maintainable
 ******************************************************************************************/

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} from "discord.js";

/* ========================================================================================
 * CONFIG
 * ====================================================================================== */

const CONFIG = {
  DEFAULT_COLOR: 0x2f3136,
  MAX_DELETE_TIME: 60 * 60, // 1 hour
};

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

function parseHexColor(input) {
  if (!input) return CONFIG.DEFAULT_COLOR;
  if (!/^#?[0-9a-fA-F]{6}$/.test(input)) return CONFIG.DEFAULT_COLOR;
  return parseInt(input.replace("#", ""), 16);
}

function buildMentions({
  everyone,
  here,
  user,
  role,
}) {
  let out = "";

  if (everyone) out += "@everyone ";
  if (here) out += "@here ";
  if (user) out += `${user} `;
  if (role) out += `${role} `;

  return out.trim();
}

function hasPermission(interaction) {
  return interaction.memberPermissions.has(PermissionFlagsBits.Administrator);
}

function canMentionEveryone(interaction) {
  return interaction.guild.members.me.permissions.has(
    PermissionFlagsBits.MentionEveryone
  );
}

/* ========================================================================================
 * COMMAND DATA
 * ====================================================================================== */

export const data = new SlashCommandBuilder()
  .setName("say")
  .setDescription("🗣️ Bot gửi tin nhắn thay bạn (Admin only)")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

  .addStringOption(o =>
    o.setName("message")
      .setDescription("Nội dung cần gửi")
      .setRequired(true)
  )

  .addBooleanOption(o =>
    o.setName("embed")
      .setDescription("Gửi dưới dạng embed")
  )

  .addChannelOption(o =>
    o.setName("channel")
      .setDescription("Kênh gửi (mặc định: kênh hiện tại)")
      .addChannelTypes(ChannelType.GuildText)
  )

  .addBooleanOption(o =>
    o.setName("everyone")
      .setDescription("Mention @everyone")
  )

  .addBooleanOption(o =>
    o.setName("here")
      .setDescription("Mention @here")
  )

  .addUserOption(o =>
    o.setName("mention_user")
      .setDescription("Mention 1 người dùng")
  )

  .addRoleOption(o =>
    o.setName("mention_role")
      .setDescription("Mention 1 role")
  )

  .addStringOption(o =>
    o.setName("title")
      .setDescription("Tiêu đề embed")
  )

  .addStringOption(o =>
    o.setName("color")
      .setDescription("Màu embed HEX (#ff0000)")
  )

  .addIntegerOption(o =>
    o.setName("delete_after")
      .setDescription("Tự xoá sau X giây (tối đa 3600)")
      .setMinValue(5)
      .setMaxValue(CONFIG.MAX_DELETE_TIME)
  );

/* ========================================================================================
 * EXECUTE
 * ====================================================================================== */

export async function execute(interaction) {
  try {
    /* ================= PERMISSION ================= */

    if (!hasPermission(interaction)) {
      return interaction.reply({
        content: "❌ Chỉ **Admin** mới được dùng lệnh này.",
        ephemeral: true,
      });
    }

    /* ================= OPTIONS ================= */

    const message = interaction.options.getString("message");
    const useEmbed = interaction.options.getBoolean("embed") ?? false;

    const channel =
      interaction.options.getChannel("channel") || interaction.channel;

    const mentionEveryone = interaction.options.getBoolean("everyone") ?? false;
    const mentionHere = interaction.options.getBoolean("here") ?? false;
    const mentionUser = interaction.options.getUser("mention_user");
    const mentionRole = interaction.options.getRole("mention_role");

    const title = interaction.options.getString("title");
    const colorInput = interaction.options.getString("color");
    const deleteAfter = interaction.options.getInteger("delete_after");

    /* ================= VALIDATION ================= */

    if (!channel?.isTextBased()) {
      return interaction.reply({
        content: "❌ Kênh không hợp lệ để gửi tin nhắn.",
        ephemeral: true,
      });
    }

    if (mentionEveryone && !canMentionEveryone(interaction)) {
      return interaction.reply({
        content: "❌ Bot không có quyền mention @everyone.",
        ephemeral: true,
      });
    }

    /* ================= BUILD MENTIONS ================= */

    const mentionText = buildMentions({
      everyone: mentionEveryone,
      here: mentionHere,
      user: mentionUser,
      role: mentionRole,
    });

    /* ================= BUILD PAYLOAD ================= */

    let payload;

    if (useEmbed) {
      const color = parseHexColor(colorInput);

      const embed = new EmbedBuilder()
        .setDescription(message)
        .setColor(color)
        .setTimestamp()
        .setFooter({
          text: `Gửi bởi ${interaction.user.tag}`,
          iconURL: interaction.user.displayAvatarURL({ dynamic: true }),
        });

      if (title) embed.setTitle(title);

      payload = {
        content: mentionText || null,
        embeds: [embed],
      };
    } else {
      payload = {
        content: `${mentionText ? mentionText + " " : ""}${message}`,
      };
    }

    /* ================= SEND ================= */

    const sentMessage = await channel.send(payload);

    await interaction.reply({
      content: "✅ Đã gửi tin nhắn thành công.",
      ephemeral: true,
    });

    /* ================= AUTO DELETE ================= */

    if (deleteAfter) {
      setTimeout(async () => {
        try {
          await sentMessage.delete();
        } catch {
          // message already deleted or missing perms
        }
      }, deleteAfter * 1000);
    }

  } catch (err) {
    console.error("[SAY COMMAND ERROR]", err);

    if (!interaction.replied) {
      await interaction.reply({
        content: "❌ Có lỗi xảy ra khi gửi tin nhắn.",
        ephemeral: true,
      });
    }
  }
}

/* ========================================================================================
 * EXPORT
 * ====================================================================================== */

export default { data, execute };
