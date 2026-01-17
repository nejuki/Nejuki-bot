import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder
} from "discord.js";

/* ================== CONFIG ================== */
const CONFIG = {
  DEFAULT_COLOR: 0x2f3136,
  MAX_DELETE_TIME: 60 * 60, // 1h
};
/* ============================================ */

export const data = new SlashCommandBuilder()
  .setName("say")
  .setDescription("🗣️ Bot gửi tin nhắn thay bạn (chỉ Admin)")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

  .addStringOption(o =>
    o.setName("message")
      .setDescription("Nội dung cần gửi")
      .setRequired(true)
  )

  .addBooleanOption(o =>
    o.setName("embed")
      .setDescription("Gửi dưới dạng embed không?")
      .setRequired(false)
  )

  .addChannelOption(o =>
    o.setName("channel")
      .setDescription("Kênh gửi (mặc định: kênh hiện tại)")
      .addChannelTypes(ChannelType.GuildText)
      .setRequired(false)
  )

  .addBooleanOption(o =>
    o.setName("everyone")
      .setDescription("Mention @everyone")
      .setRequired(false)
  )

  .addBooleanOption(o =>
    o.setName("here")
      .setDescription("Mention @here")
      .setRequired(false)
  )

  .addUserOption(o =>
    o.setName("mention_user")
      .setDescription("Mention 1 người dùng")
      .setRequired(false)
  )

  .addRoleOption(o =>
    o.setName("mention_role")
      .setDescription("Mention 1 role")
      .setRequired(false)
  )

  .addStringOption(o =>
    o.setName("title")
      .setDescription("Tiêu đề embed")
      .setRequired(false)
  )

  .addStringOption(o =>
    o.setName("color")
      .setDescription("Màu embed (hex: #ff0000 hoặc ff0000)")
      .setRequired(false)
  )

  .addIntegerOption(o =>
    o.setName("delete_after")
      .setDescription("Tự xoá sau X giây (tối đa 3600)")
      .setMinValue(5)
      .setMaxValue(CONFIG.MAX_DELETE_TIME)
      .setRequired(false)
  );

export async function execute(interaction) {
  try {
    /* ========== PERMISSION CHECK ========== */
    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "❌ Chỉ **Admin** mới được dùng lệnh này.",
        ephemeral: true
      });
    }

    const message = interaction.options.getString("message");
    const useEmbed = interaction.options.getBoolean("embed") ?? false;
    const channel = interaction.options.getChannel("channel") || interaction.channel;

    const pingEveryone = interaction.options.getBoolean("everyone") ?? false;
    const pingHere = interaction.options.getBoolean("here") ?? false;
    const pingUser = interaction.options.getUser("mention_user");
    const pingRole = interaction.options.getRole("mention_role");

    const title = interaction.options.getString("title");
    const colorInput = interaction.options.getString("color");
    const deleteAfter = interaction.options.getInteger("delete_after");

    /* ========== MENTION BUILD ========== */
    let mentionText = "";

    if (pingEveryone) {
      if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.MentionEveryone)) {
        return interaction.reply({
          content: "❌ Bot không có quyền mention @everyone.",
          ephemeral: true
        });
      }
      mentionText += "@everyone ";
    }

    if (pingHere) mentionText += "@here ";
    if (pingUser) mentionText += `${pingUser} `;
    if (pingRole) mentionText += `${pingRole} `;

    /* ========== EMBED BUILD ========== */
    let payload = {};

    if (useEmbed) {
      let color = CONFIG.DEFAULT_COLOR;

      if (colorInput) {
        const hex = colorInput.replace("#", "");
        if (/^[0-9A-Fa-f]{6}$/.test(hex)) {
          color = parseInt(hex, 16);
        }
      }

      const embed = new EmbedBuilder()
        .setDescription(message)
        .setColor(color)
        .setTimestamp();

      if (title) embed.setTitle(title);

      embed.setFooter({
        text: `Gửi bởi ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL({ dynamic: true })
      });

      payload = {
        content: mentionText || null,
        embeds: [embed]
      };

    } else {
      payload = {
        content: `${mentionText}${message}`
      };
    }

    /* ========== SEND MESSAGE ========== */
    const sentMsg = await channel.send(payload);

    await interaction.reply({
      content: "✅ Đã gửi tin nhắn thành công.",
      ephemeral: true
    });

    /* ========== AUTO DELETE ========== */
    if (deleteAfter) {
      setTimeout(async () => {
        try {
          await sentMsg.delete();
        } catch (_) {}
      }, deleteAfter * 1000);
    }

  } catch (err) {
    console.error("[SAY CMD ERROR]", err);

    if (!interaction.replied) {
      await interaction.reply({
        content: "❌ Có lỗi xảy ra khi gửi tin nhắn.",
        ephemeral: true
      });
    }
  }
}
