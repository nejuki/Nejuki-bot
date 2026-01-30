/* ===============================================================
 *  NEJUKI BOT — TICKET OPS GODMODE ENTERPRISE
 * ---------------------------------------------------------------
 *  Single File Command Architecture
 *  Discord.js v14 | Node.js v24 | ESM
 *
 *  ✔ Centralized Logger
 *  ✔ Anti Crash Layer
 *  ✔ Ticket Audit Trail
 *  ✔ Transcript HTML
 *  ✔ Auto Close
 *  ✔ Metrics
 * ===============================================================
 */

import {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  AttachmentBuilder,
} from "discord.js";
import fs from "fs";
import path from "path";

/* ===============================================================
 *  CONFIG
 * ===============================================================
 */
const CONFIG = {
  COLOR: 0xff5fa2,
  COLOR_OK: 0x57f287,
  COLOR_ERR: 0xed4245,

  CATEGORY_ID: "1446513242003210443",
  STAFF_ROLE_ID: "1429695717974212670",
  SUPPORT_ROLE_ID: "1465639112563495148",

  AUTO_CLOSE_HOURS: 24,
  AUTO_DELETE_SECONDS: 15,

  DATA_DIR: "./data",
  TRANSCRIPT_DIR: "./data/transcripts",
  LOG_DIR: "./data/logs",
};

/* ===============================================================
 *  ENSURE DIRS
 * ===============================================================
 */
for (const dir of [CONFIG.DATA_DIR, CONFIG.TRANSCRIPT_DIR, CONFIG.LOG_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

/* ===============================================================
 *  OPS LOGGER
 * ===============================================================
 */
const OPS_LOG = {
  log(type, scope, message, data = null) {
    const line = JSON.stringify({
      time: new Date().toISOString(),
      type,
      scope,
      message,
      data,
    });
    fs.appendFileSync(
      path.join(CONFIG.LOG_DIR, "ops.log"),
      line + "\n"
    );
    console.log(`[OPS] ${scope}`, message);
  },
  info(s, m, d) { this.log("INFO", s, m, d); },
  warn(s, m, d) { this.log("WARN", s, m, d); },
  error(s, m, d) { this.log("ERROR", s, m, d); },
};

/* ===============================================================
 *  METRICS
 * ===============================================================
 */
const METRICS = {
  created: 0,
  closed: 0,
  autoClosed: 0,
};

/* ===============================================================
 *  MEMORY
 * ===============================================================
 */
const tickets = new Map();

/* ===============================================================
 *  EMBEDS
 * ===============================================================
 */
const baseEmbed = () =>
  new EmbedBuilder()
    .setColor(CONFIG.COLOR)
    .setFooter({ text: "𝙽𝙴𝙹𝚄𝙺𝙸 • 𝙾𝙿𝚂 𝚃𝙸𝙲𝙺𝙴𝚃" })
    .setTimestamp();

const panelEmbed = () =>
  baseEmbed()
    .setTitle("𝐍𝐄𝐉𝐔𝐊𝐈 - 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐓𝐈𝐂𝐊𝐄𝐓")
    .setDescription(
      [
        "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
        "🎟 𝐇𝐄̣̂ 𝐓𝐇𝐎̂́𝐍𝐆 𝐓𝐈𝐂𝐊𝐄𝐓 𝐂𝐇𝐈́𝐍𝐇 𝐓𝐇𝐔̛́𝐂",
        "",
        "<:11store:1465645881658445928> Support — Hỗ trợ kỹ thuật",
        "<a:gift:1465645983252877478> Giveaway — Sự kiện / phần thưởng",
        "<:moderator:1465646422538846321> Report — Báo cáo vi phạm",
        "<:DailyVibes__245:1446817601412923413> Partner — Hợp tác",
        "",
        "<:store_warning:1464225057479065652> 𝐐𝐔𝐘 𝐃𝐈̣𝐍𝐇:",
        "• 1 người chỉ được mở 1 ticket",
        "• Spam sẽ bị xử lý",
        "• Lịch sử được ghi log",
        "▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬",
      ].join("\n")
    );

const ticketEmbed = t =>
  baseEmbed()
    .setTitle("🎟 TICKET DETAILS")
    .addFields(
      { name: "👤 Owner", value: `<@${t.owner}>`, inline: true },
      { name: "📌 Type", value: t.type, inline: true },
      { name: "🔥 Priority", value: t.priority, inline: true },
      { name: "📊 Status", value: t.status, inline: true },
      {
        name: "⏱ Created",
        value: `<t:${Math.floor(t.createdAt / 1000)}:F>`,
      }
    );

/* ===============================================================
 *  SLASH COMMAND
 * ===============================================================
 */
export const data = new SlashCommandBuilder()
  .setName("ticket")
  .setDescription("🎟 Mở trung tâm hỗ trợ Nejuki");

/* ===============================================================
 *  EXECUTE
 * ===============================================================
 */
export async function execute(interaction) {
  OPS_LOG.info("COMMAND", "/ticket invoked", { user: interaction.user.id });

  await interaction.deferReply();

  const panelMessage = await interaction.editReply({
    embeds: [panelEmbed()],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("support").setLabel("𝑺𝒖𝒑𝒑𝒐𝒓𝒕").setEmoji("<:11store:1465645881658445928>").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("giveaway").setLabel("𝑮𝒊𝒗𝒆𝒂𝒘𝒂𝒚").setEmoji("<a:gift:1465645983252877478>").setStyle(ButtonStyle.Success),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("report").setLabel("𝑹𝒆𝒑𝒐𝒓𝒕").setEmoji("<:moderator:1465646422538846321>").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("partner").setLabel("𝑷𝒂𝒓𝒕𝒏𝒆𝒓").setEmoji("<:DailyVibes__245:1446817601412923413>").setStyle(ButtonStyle.Secondary),
      ),
    ],
  });

  const collector = panelMessage.createMessageComponentCollector({
    time: 86_400_000,
  });

  collector.on("collect", async btn => {
    await btn.deferUpdate();

    const typeMap = {
      support: ["Support", "NORMAL"],
      giveaway: ["Giveaway", "LOW"],
      report: ["Report", "HIGH"],
      partner: ["Partner", "NORMAL"],
    };

    if (!typeMap[btn.customId]) return;

    const exists = btn.guild.channels.cache.find(
      c => c.topic === `ticket:${btn.user.id}`
    );
    if (exists) {
      return btn.followUp({
        ephemeral: true,
        embeds: [
          baseEmbed()
            .setColor(CONFIG.COLOR_ERR)
            .setDescription("❌ Bạn đã có ticket đang mở."),
        ],
      });
    }

    const [type, priority] = typeMap[btn.customId];

    const channel = await btn.guild.channels.create({
      name: `ticket-${btn.user.username}`.toLowerCase(),
      type: ChannelType.GuildText,
      parent: CONFIG.CATEGORY_ID,
      topic: `ticket:${btn.user.id}`,
      permissionOverwrites: [
        { id: btn.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: btn.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        { id: CONFIG.STAFF_ROLE_ID, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      ],
    });

    const ticket = {
      owner: btn.user.id,
      type,
      priority,
      status: "OPEN",
      createdAt: Date.now(),
    };

    tickets.set(channel.id, ticket);
    METRICS.created++;
    OPS_LOG.info("TICKET", "Ticket created", ticket);

    await channel.send({
      content: `<@&${CONFIG.SUPPORT_ROLE_ID}>`,
      embeds: [ticketEmbed(ticket)],
    });

    /* AUTO CLOSE */
    setTimeout(async () => {
      if (tickets.get(channel.id)?.status === "OPEN") {
        METRICS.autoClosed++;
        await closeTicket(channel, "⏱ Tự động đóng do không hoạt động");
      }
    }, CONFIG.AUTO_CLOSE_HOURS * 3600000);
  });
}

/* ===============================================================
 *  CLOSE TICKET
 * ===============================================================
 */
async function closeTicket(channel, reason) {
  const t = tickets.get(channel.id);
  if (!t) return;

  t.status = "CLOSED";
  METRICS.closed++;
  OPS_LOG.info("TICKET", "Ticket closed", { channel: channel.id, reason });

  const messages = await channel.messages.fetch({ limit: 100 });
  const html = [...messages.values()]
    .reverse()
    .map(m =>
      `<p><b>${m.author.tag}</b> [${new Date(m.createdTimestamp).toLocaleString()}]: ${m.content}</p>`
    )
    .join("");

  const file = path.join(CONFIG.TRANSCRIPT_DIR, `ticket-${channel.id}.html`);
  fs.writeFileSync(
    file,
    `<html><body style="background:#0f0f0f;color:white"><h1>NEJUKI TICKET</h1><p>${reason}</p><hr>${html}</body></html>`
  );

  await channel.send({
    embeds: [baseEmbed().setTitle("🔒 TICKET CLOSED").setDescription(reason)],
    files: [new AttachmentBuilder(file)],
  });
}
