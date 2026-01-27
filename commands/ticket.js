import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  AttachmentBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

export const data = new SlashCommandBuilder()
  .setName("ticket")
  .setDescription("Send panel ticket bot Nejuki");

// ================= MEMORY =================
const tickets = new Map(); 
// channelId => { owner, staff, status, type, createdAt, lastMessage }

// ================= COMMAND =================
export async function execute(interaction) {

  // ===== CONFIG =====
  const SUPPORT_ROLE_ID = "1465639112563495148";
  const STAFF_ROLE_ID = "1429695717974212670";
  const TICKET_CATEGORY_ID = "1446513242003210443";
  const AUTO_CLOSE_HOURS = 24;

  // ================= PANEL =================
  const panelEmbed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("<a:amor_tick:1465646645092810937> 𝐍𝐄𝐉𝐔𝐊𝐈 — 𝐓𝐈𝐂𝐊𝐄𝐓 𝐂𝐄𝐍𝐓𝐄𝐑")
    .setDescription(
      "━━━━━━━━━━━━━━━━━━━━━━\n" +
      "<a:DailyVibes__357:1462274924344377446> **Chọn đúng mục để được hỗ trợ nhanh nhất**\n\n" +
      "<:moderator:1465646422538846321> **HỖ TRỢ KỸ THUẬT**\n" +
      "<a:gift:1465645983252877478> **GIVEAWAY & PHẦN THƯỞNG**\n" +
      "<:11store:1465645881658445928> **TỐ CÁO VI PHẠM**\n" +
      "<:DailyVibes__245:1446817601412923413> **HỢP TÁC / PARTNER**\n\n" +
      "<a:DailyVibes__279:1460463918509195327> 𝐒𝐩𝐚𝐦 𝐭𝐢𝐜𝐤𝐞𝐭 𝐬𝐞̃ 𝐛𝐢̣ 𝐱𝐮̛̉ 𝐥𝐲́\n"
    )
    .setFooter({ text: "Nejuki Ticket" })
    .setTimestamp();

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("t_support").setEmoji("<:moderator:1465646422538846321>").setLabel("𝑯𝒐̂̃ 𝒕𝒓𝒐̛̣ - 𝑺𝒖𝒑𝒑𝒐𝒓𝒕").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("t_giveaway").setEmoji("<a:gift:1465645983252877478>").setLabel("𝑮𝒊𝒗𝒆𝒂𝒘𝒂𝒚").setStyle(ButtonStyle.Success)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("t_report").setEmoji("<:11store:1465645881658445928>").setLabel("𝑻𝒐̂́ 𝒄𝒂́𝒐 - 𝑹𝒆𝒑𝒐𝒓𝒕").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("t_partner").setEmoji("<:DailyVibes__245:1446817601412923413>").setLabel("𝑯𝒐̛̣𝒑 𝒕𝒂́𝒄 - 𝑷𝒂𝒓𝒕𝒏𝒆𝒓").setStyle(ButtonStyle.Secondary)
  );

  const panelMsg = await interaction.reply({
    embeds: [panelEmbed],
    components: [row1, row2],
    fetchReply: true
  });

  // ================= PANEL COLLECTOR =================
  const panelCollector = panelMsg.createMessageComponentCollector({ time: 1000 * 60 * 60 * 24 });

  panelCollector.on("collect", async (btn) => {

    const map = {
      t_support: { key: "Hỗ trợ kỹ thuật", short: "support" },
      t_giveaway: { key: "Giveaway", short: "giveaway" },
      t_report: { key: "Tố cáo", short: "report" },
      t_partner: { key: "Hợp tác", short: "partner" },
    };
    if (!map[btn.customId]) return;
    const type = map[btn.customId];

    const exist = btn.guild.channels.cache.find(c => c.topic === `ticket:${btn.user.id}`);
    if (exist) return btn.reply({ content: "❗ Bạn đã có ticket đang mở.", ephemeral: true });

    // ================= CREATE CHANNEL =================
    const channel = await btn.guild.channels.create({
      name: `ticket-${type.short}-${btn.user.username}`.toLowerCase(),
      type: ChannelType.GuildText,
      parent: TICKET_CATEGORY_ID,
      topic: `ticket:${btn.user.id}`,
      permissionOverwrites: [
        { id: btn.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: btn.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
        { id: STAFF_ROLE_ID, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
      ]
    });

    tickets.set(channel.id, {
      owner: btn.user.id,
      staff: null,
      status: "open",
      type: type.key,
      createdAt: Date.now(),
      lastMessage: Date.now(),
    });

    // ================= EMBED =================
    const buildEmbed = () => {
      const t = tickets.get(channel.id);
      return new EmbedBuilder()
        .setColor(t.status === "open" ? 0x2ecc71 : 0xe74c3c)
        .setTitle("<a:w111:1426622816437928046> 𝐓𝐈𝐂𝐊𝐄𝐓 — NEJUKI SUPPORT")
        .addFields(
          { name: "<:DailyVibes__283:1465647760454844436> Loại", value: `**${t.type}**`, inline: true },
          { name: "<:DailyVibes__283:1465647760454844436> Người tạo", value: `<@${t.owner}>`, inline: true },
          { name: "<:DailyVibes__283:1465647760454844436> Staff", value: t.staff ? `<@${t.staff}>` : "Chưa có", inline: true },
          { name: "<:DailyVibes__283:1465647760454844436> Trạng thái", value: t.status === "open" ? "🟢 Đang mở" : "🔒 Đã đóng", inline: true },
          { name: "<:DailyVibes__283:1465647760454844436> Tạo lúc", value: `<t:${Math.floor(t.createdAt/1000)}:R>`, inline: true },
          { name: "<:DailyVibes__283:1465647760454844436> Hướng dẫn", value: "• Trình bày rõ ràng\n• Gửi bằng chứng nếu có" },
          { name: "<:DailyVibes__283:1465647760454844436> Quy định", value: "• Không spam\n• Không xúc phạm\n• Không tag staff liên tục" },
        )
        .setFooter({ text: "Nejuki Ticket" })
        .setTimestamp();
    };

    const rowA = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("claim").setEmoji("📌").setLabel("Nhận").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("release").setEmoji("🔁").setLabel("Trả").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("rename").setEmoji("🏷").setLabel("Đổi tên").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("add").setEmoji("➕").setLabel("Add").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("remove").setEmoji("➖").setLabel("Remove").setStyle(ButtonStyle.Primary),
    );

    const rowB = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("close").setEmoji("🔒").setLabel("Đóng").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("reopen").setEmoji("🔓").setLabel("Mở lại").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("delete").setEmoji("🗑").setLabel("Xoá").setStyle(ButtonStyle.Secondary),
    );

    const ticketMsg = await channel.send({
      content: `<@&${SUPPORT_ROLE_ID}> 📣 **Ticket mới được tạo!**`,
      embeds: [buildEmbed()],
      components: [rowA, rowB],
      allowedMentions: { roles: [SUPPORT_ROLE_ID] }
    });

    // ================= AUTO REMIND =================
    setTimeout(async () => {
      const t = tickets.get(channel.id);
      if (!t || t.staff) return;
      await channel.send(`<@&${SUPPORT_ROLE_ID}> ⏰ **Ticket chưa có ai nhận sau 10 phút!**`);
    }, 10 * 60 * 1000);

    // ================= AUTO CLOSE =================
    setTimeout(async () => {
      const t = tickets.get(channel.id);
      if (!t || t.status === "closed") return;
      await channel.send("⏱ **Ticket không hoạt động trong 24h — tự động đóng.**");
      await autoClose(channel, buildEmbed);
    }, AUTO_CLOSE_HOURS * 60 * 60 * 1000);

    // ================= COLLECTOR =================
    const col = ticketMsg.createMessageComponentCollector();

    col.on("collect", async (i) => {

      const t = tickets.get(channel.id);
      if (!t) return;

      // ===== CLAIM =====
      if (i.customId === "claim") {
        if (!i.member.roles.cache.has(SUPPORT_ROLE_ID))
          return i.reply({ content: "❌ Chỉ support được nhận.", ephemeral: true });

        t.staff = i.user.id;
        await ticketMsg.edit({ embeds: [buildEmbed()] });
        return i.reply({ content: "✅ Bạn đã nhận ticket.", ephemeral: true });
      }

      // ===== RELEASE =====
      if (i.customId === "release") {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID))
          return i.reply({ content: "❌ Chỉ staff được trả.", ephemeral: true });

        t.staff = null;
        await ticketMsg.edit({ embeds: [buildEmbed()] });
        await channel.send(`<@&${SUPPORT_ROLE_ID}> ⚠ Ticket cần người khác nhận!`);
        return i.reply({ content: "🔁 Đã trả ticket.", ephemeral: true });
      }

      // ===== RENAME =====
      if (i.customId === "rename") {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID))
          return i.reply({ content: "❌ Chỉ staff được đổi tên.", ephemeral: true });

        const modal = new ModalBuilder().setCustomId("rename_modal").setTitle("🏷 Đổi tên ticket");
        modal.addComponents(new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId("name").setLabel("Tên mới").setStyle(TextInputStyle.Short).setRequired(true)
        ));
        return i.showModal(modal);
      }

      // ===== ADD / REMOVE =====
      if (["add", "remove"].includes(i.customId)) {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID))
          return i.reply({ content: "❌ Chỉ staff được dùng.", ephemeral: true });

        const modal = new ModalBuilder()
          .setCustomId(i.customId + "_modal")
          .setTitle(i.customId === "add" ? "➕ Add Member" : "➖ Remove Member");

        modal.addComponents(new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId("userid").setLabel("User ID").setStyle(TextInputStyle.Short).setRequired(true)
        ));
        return i.showModal(modal);
      }

      // ===== CLOSE =====
      if (i.customId === "close") {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID) && i.user.id !== t.owner)
          return i.reply({ content: "❌ Không có quyền.", ephemeral: true });

        await autoClose(channel, buildEmbed);
        return i.reply({ content: "🔒 Ticket đã đóng.", ephemeral: true });
      }

      // ===== REOPEN =====
      if (i.customId === "reopen") {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID))
          return i.reply({ content: "❌ Chỉ staff.", ephemeral: true });

        t.status = "open";
        await channel.permissionOverwrites.edit(t.owner, { SendMessages: true });
        await channel.permissionOverwrites.edit(STAFF_ROLE_ID, { SendMessages: true });
        await ticketMsg.edit({ embeds: [buildEmbed()] });
        return channel.send("🔓 **Ticket đã được mở lại.**");
      }

      // ===== DELETE =====
      if (i.customId === "delete") {
        if (!i.member.roles.cache.has(STAFF_ROLE_ID))
          return i.reply({ content: "❌ Chỉ staff.", ephemeral: true });

        await channel.send("🗑 **Ticket sẽ bị xoá sau 5 giây...**");
        setTimeout(() => channel.delete().catch(()=>{}), 5000);
      }
    });

    // ===== MODAL HANDLER (GLOBAL) =====
    interaction.client.on("interactionCreate", async (m) => {
      if (!m.isModalSubmit()) return;
      if (m.channelId !== channel.id) return;

      if (m.customId === "rename_modal") {
        const name = m.fields.getTextInputValue("name");
        await channel.setName(name.toLowerCase().replace(/ /g, "-"));
        return m.reply({ content: "✅ Đã đổi tên ticket.", ephemeral: true });
      }

      if (m.customId === "add_modal") {
        const id = m.fields.getTextInputValue("userid");
        await channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true });
        return m.reply({ content: "➕ Đã add thành viên.", ephemeral: true });
      }

      if (m.customId === "remove_modal") {
        const id = m.fields.getTextInputValue("userid");
        await channel.permissionOverwrites.delete(id).catch(()=>{});
        return m.reply({ content: "➖ Đã remove thành viên.", ephemeral: true });
      }
    });

    return btn.reply({ content: `✅ Ticket đã tạo: ${channel}`, ephemeral: true });
  });

  // ================= AUTO CLOSE FUNCTION =================
  async function autoClose(channel, buildEmbed) {
    const t = tickets.get(channel.id);
    if (!t) return;

    // transcript
    let all = [], lastId;
    while (true) {
      const msgs = await channel.messages.fetch({ limit: 100, before: lastId });
      if (!msgs.size) break;
      all.push(...msgs.values());
      lastId = msgs.last().id;
    }
    all = all.reverse();

    let text = `NEJUKI ENTERPRISE TRANSCRIPT\n`;
    text += `Owner: ${t.owner}\nStaff: ${t.staff || "None"}\nType: ${t.type}\n\n`;

    for (const m of all) {
      const time = new Date(m.createdTimestamp).toLocaleString();
      text += `[${time}] ${m.author.tag}: ${m.content || "(no text)"}\n`;
      m.attachments.forEach(a => text += `  📎 ${a.url}\n`);
    }

    const file = new AttachmentBuilder(Buffer.from(text, "utf8"), { name: `${channel.name}-log.txt` });
    await channel.send({ content: "🧾 **Transcript:**", files: [file] });

    t.status = "closed";
    await channel.permissionOverwrites.edit(t.owner, { SendMessages: false });
    await channel.permissionOverwrites.edit(STAFF_ROLE_ID, { SendMessages: false });
  }
}
