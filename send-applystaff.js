/******************************************************************************************
 * DAILYVIBES — STAFF APPLICATION SYSTEM
 * Bot: Nejuki
 * File: send-applystaff.js
 * Mode: Production | Stable | Anti-crash
 ******************************************************************************************/

import "dotenv/config";
import {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  Events,
} from "discord.js";

/* ========================================================================================
 * CONFIG
 * ====================================================================================== */

const CONFIG = {
  SERVER_NAME: "DailyVibes",

  COLORS: {
    BRAND: 0x5865f2,
    SUCCESS: 0x57f287,
    ERROR: 0xed4245,
    WARNING: 0xfaa61a,
  },

  CHANNELS: {
    APPLY: "1451550361067454555",
    REVIEW: "1451550439865585777",
    FOUNDER: "1451582035167805520",
  },

  ROLES: {
    HR: ["1435947095314927666", "1429695717974212670"],
    MAP: {
      moderator: { id: "1438211112503087144", label: "Moderator" },
      staff: { id: "1429695717974212670", label: "Staff" },
      admin: { id: "1429695537413619836", label: "Administrator" },
      receptionist: { id: "1429696104978714724", label: "Lễ Tân" },
      developer: {
        id: "1429804220063813653",
        label: "Developer",
      },
    },
  },

  BANNER:
    "https://cdn.discordapp.com/attachments/1450988941447528530/1452300925136932946/ccacb1f2-f768-4e9a-b4fa-83af66b14fd3.gif?ex=69495022&is=6947fea2&hm=ca06e6ed58653d3b3b935ce0396858f0729eb9a8c8bbccaf290d329b53b051db&",

  FOOTER: "Nejuki • DailyVibes Staff System",
};

/* ========================================================================================
 * CLIENT
 * ====================================================================================== */

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

/* ========================================================================================
 * UTILS
 * ====================================================================================== */

const isHR = (member) =>
  member.roles.cache.some((r) => CONFIG.ROLES.HR.includes(r.id));

/* ========================================================================================
 * EMBEDS
 * ====================================================================================== */

function buildApplyEmbed(guild) {
  return new EmbedBuilder()
    .setColor(CONFIG.COLORS.BRAND)
    .setAuthor({
      name: `${CONFIG.SERVER_NAME} • Tuyển dụng Staff`,
      iconURL: guild.iconURL({ size: 256 }) ?? undefined,
    })
    .setTitle("📋 MỞ ĐƠN ỨNG TUYỂN NHÂN SỰ")
    .setDescription(
`Chào mừng bạn đến với **${CONFIG.SERVER_NAME}**.

Chúng tôi đang tìm kiếm những thành viên **nghiêm túc – có trách nhiệm – tôn trọng cộng đồng**
để cùng xây dựng và vận hành server lâu dài.

━━━━━━━━━━━━━━━━━━
🎯 **CÁC VỊ TRÍ TUYỂN DỤNG**

🛡 **Moderator**
• Quản lý chat, xử lý vi phạm  
• Online tối thiểu **1–2 giờ/ngày**

🧩 **Staff**
• Hỗ trợ hoạt động & thành viên  
• Thái độ tích cực, hợp tác tốt

👑 **Administrator**
• Quản lý hệ thống & nhân sự  
• Yêu cầu kinh nghiệm Staff

🎀 **Lễ Tân**
• Hướng dẫn người mới  
• Giao tiếp lịch sự, thân thiện

💻 **Developer**
• Biết **JavaScript / Python / ngôn ngữ khác**  
• Hỗ trợ bot, tool, website  
• Có tư duy logic & trách nhiệm

━━━━━━━━━━━━━━━━━━
📌 **YÊU CẦU CHUNG**
• Online ổn định  
• Không toxic, không lạm quyền  
• Tuân thủ nội quy Staff  

🎁 **QUYỀN LỢI**
• Role & quyền hạn riêng  
• Môi trường làm việc chuyên nghiệp  
• Cơ hội phát triển lâu dài  

⚠️ **LƯU Ý**
• Đơn được xét duyệt kỹ  
• Không duyệt ồ ạt  
• Có thể bị từ chối mà không ảnh hưởng cá nhân  

━━━━━━━━━━━━━━━━━━
👉 Nhấn nút bên dưới để bắt đầu ứng tuyển.
`
    )
    .setImage(CONFIG.BANNER)
    .setFooter({ text: CONFIG.FOOTER });
}

function buildDMApproved({ guild, roleLabel, reviewer }) {
  return new EmbedBuilder()
    .setColor(CONFIG.COLORS.SUCCESS)
    .setTitle("🎉 ĐƠN ỨNG TUYỂN ĐÃ ĐƯỢC DUYỆT")
    .setDescription(
`Chúc mừng bạn!

Đơn ứng tuyển **${roleLabel}** tại **${CONFIG.SERVER_NAME}** của bạn đã được **CHẤP NHẬN**.

📌 Bạn đã được cấp role tương ứng trong server.
Vui lòng đọc kỹ nội quy Staff và thực hiện đúng trách nhiệm được giao.

Chúc bạn có một hành trình làm Staff thật hiệu quả 💙`
    )
    .setThumbnail(guild.iconURL({ size: 512 }) ?? undefined)
    .setFooter({
      text: `Duyệt bởi: ${reviewer} • Nejuki`,
    })
    .setTimestamp();
}

function buildDMRejected({ guild, roleLabel, reason, reviewer }) {
  return new EmbedBuilder()
    .setColor(CONFIG.COLORS.ERROR)
    .setTitle("📌 KẾT QUẢ ỨNG TUYỂN")
    .setDescription(
`Cảm ơn bạn đã ứng tuyển vào vị trí **${roleLabel}** tại **${CONFIG.SERVER_NAME}**.

Rất tiếc, đơn của bạn **chưa phù hợp ở thời điểm hiện tại**.

📝 **Phản hồi từ HR/Admin**
${reason}

Bạn hoàn toàn có thể cải thiện và ứng tuyển lại trong tương lai.`
    )
    .setThumbnail(guild.iconURL({ size: 512 }) ?? undefined)
    .setFooter({
      text: `Xử lý bởi: ${reviewer} • Nejuki`,
    })
    .setTimestamp();
}

/* ========================================================================================
 * COMPONENTS
 * ====================================================================================== */

const applyButtons = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId("apply_open")
    .setLabel("📝 Ứng tuyển Staff")
    .setStyle(ButtonStyle.Primary)
);

const roleSelect = new ActionRowBuilder().addComponents(
  new StringSelectMenuBuilder()
    .setCustomId("select_role")
    .setPlaceholder("Chọn vị trí bạn muốn ứng tuyển")
    .addOptions(
      Object.entries(CONFIG.ROLES.MAP).map(([key, role]) => ({
        label: role.label,
        value: key,
      }))
    )
);

/* ========================================================================================
 * SEND APPLY MESSAGE
 * ====================================================================================== */

async function sendApply() {
  const channel = await client.channels.fetch(CONFIG.CHANNELS.APPLY);
  await channel.send({
    embeds: [buildApplyEmbed(channel.guild)],
    components: [applyButtons],
  });
  console.log("✅ Apply embed sent");
}

/* ========================================================================================
 * INTERACTIONS
 * ====================================================================================== */

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    /* OPEN APPLY */
    if (interaction.isButton() && interaction.customId === "apply_open") {
      if (interaction.replied || interaction.deferred) return;
      return await interaction.deferReply({ ephemeral: true });
await interaction.editReply({
        flags: 64,
        content: "👉 Vui lòng chọn vị trí ứng tuyển:",
        components: [roleSelect],
      });
    }

    /* SELECT ROLE */
    if (interaction.isStringSelectMenu()) {
      const roleKey = interaction.values[0];
      const modal = new ModalBuilder()
        .setCustomId(`apply_${roleKey}`)
        .setTitle("ĐƠN ỨNG TUYỂN STAFF")
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("age")
              .setLabel("Bạn sinh năm bao nhiêu?")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("online")
              .setLabel("Thời gian online mỗi ngày")
              .setStyle(TextInputStyle.Short)
              .setRequired(true)
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("social")
              
.setLabel("Link mạng xã hội")
.setPlaceholder("Facebook / Instagram / GitHub (nếu có)")
              .setStyle(TextInputStyle.Short)
              .setRequired(false)
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("reason")
              .setLabel("Kinh nghiệm / Lý do ứng tuyển")
              .setStyle(TextInputStyle.Paragraph)
              .setRequired(true)
          )
        );

      return interaction.showModal(modal);
    }

    /* SUBMIT APPLY */
    if (interaction.isModalSubmit() && interaction.customId.startsWith("apply_")) {
      const roleKey = interaction.customId.replace("apply_", "");
      const role = CONFIG.ROLES.MAP[roleKey];
      const reviewChannel = await client.channels.fetch(CONFIG.CHANNELS.REVIEW);

      const embed = new EmbedBuilder()
        .setColor(CONFIG.COLORS.BRAND)
        .setTitle("📥 ĐƠN ỨNG TUYỂN MỚI")
        .addFields(
          { name: "👤 Ứng viên", value: interaction.user.tag },
          { name: "🎯 Vị trí", value: role.label },
          { name: "🎂 Năm sinh", value: interaction.fields.getTextInputValue("age") },
          { name: "⏱ Online", value: interaction.fields.getTextInputValue("online") },
          {
            name: "🔗 Mạng xã hội",
            value: interaction.fields.getTextInputValue("social") || "Không cung cấp",
          },
          { name: "📝 Lý do", value: interaction.fields.getTextInputValue("reason") }
        )
        .setFooter({ text: `UserID: ${interaction.user.id}` })
        .setTimestamp();

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`approve_${interaction.user.id}_${role.id}`)
          .setLabel("✅ Duyệt")
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`reject_${interaction.user.id}`)
          .setLabel("❌ Từ chối")
          .setStyle(ButtonStyle.Danger)
      );

      await reviewChannel.send({ embeds: [embed], components: [buttons] });

      const founder = await client.channels.fetch(CONFIG.CHANNELS.FOUNDER);
      await founder.send(`📣 Có **đơn ứng tuyển mới** từ <@${interaction.user.id}>`);

      return await interaction.deferReply({ ephemeral: true });
await interaction.editReply({
        flags: 64,
        content: "✅ Đã gửi đơn thành công. Vui lòng chờ HR/Admin xét duyệt.",
      });
    }

    /* APPROVE / REJECT */
    if (interaction.isButton()) {
      if (!isHR(interaction.member)) {
        if (!interaction.replied)
          return await interaction.deferReply({ ephemeral: true });
await interaction.editReply({
            flags: 64,
            content: "⛔ Bạn không có quyền xử lý đơn này.",
          });
        return;
      }

      const baseEmbed = EmbedBuilder.from(interaction.message.embeds[0]);

      if (interaction.customId.startsWith("approve_")) {
        const [, userId, roleId] = interaction.customId.split("_");
        const member = await interaction.guild.members.fetch(userId);
        await member.roles.add(roleId);

        await member.send({
          embeds: [
            buildDMApproved({
              guild: interaction.guild,
              roleLabel: roleId,
              reviewer: interaction.user.tag,
            }),
          ],
        });

        baseEmbed
          .setColor(CONFIG.COLORS.SUCCESS)
          .setFooter({ text: "✅ ĐÃ DUYỆT" });

        return await interaction.deferUpdate();
await interaction.editReply({
          embeds: [baseEmbed],
          components: [],
        });
      }

      if (interaction.customId.startsWith("reject_")) {
        const userId = interaction.customId.split("_")[1];

        const modal = new ModalBuilder()
          .setCustomId(`reject_reason_${userId}`)
          .setTitle("Lý do từ chối")
          .addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId("reason")
                .setLabel("Nhập lý do từ chối")
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
            )
          );

        return interaction.showModal(modal);
      }
    }

    /* REJECT MODAL */
    if (
      interaction.isModalSubmit() &&
      interaction.customId.startsWith("reject_reason_")
    ) {
      const userId = interaction.customId.replace("reject_reason_", "");
      const member = await interaction.guild.members.fetch(userId);
      const reason = interaction.fields.getTextInputValue("reason");

      await member.send({
        embeds: [
          buildDMRejected({
            guild: interaction.guild,
            roleLabel: "Staff",
            reason,
            reviewer: interaction.user.tag,
          }),
        ],
      });

      const updated = EmbedBuilder.from(interaction.message.embeds[0])
        .setColor(CONFIG.COLORS.ERROR)
        .setFooter({ text: "❌ ĐÃ TỪ CHỐI" });

      return await interaction.deferUpdate();
await interaction.editReply({
        embeds: [updated],
        components: [],
      });
    }
  } catch (err) {
    console.error("❌ Interaction error:", err);
  }
});

/* ========================================================================================
 * START
 * ====================================================================================== */

client.once(Events.ClientReady, async () => {
  console.log(`🚀 Logged in as ${client.user.tag}`);
  await sendApply();
});

client.login(process.env.TOKEN);
