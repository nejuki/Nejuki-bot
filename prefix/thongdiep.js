/* ============================================================
 * NEJ!THONGDIEP — RANDOM POSITIVE MESSAGE
 * Chuyên nghiệp • Tích cực • Nâng cấp
 * ============================================================ */

import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const CONFIG = {
  cooldown: 7000, // 7s / user+channel
  footer: "💟 DailyVibes • Mỗi ngày một chút tích cực",
  colors: [0x9b59ff, 0x3498db, 0xe67e22, 0x2ecc71, 0xe84393],
  emojis: ["<a:thotim:1459400335272579214>", "<a:Counting_Sheep:1447090624657494098>", "<:CC_Cat_LoveHappy:1437820740966682705>", "<:thoomtrang:1459400325935923201>", "<a:sf_prettyflower2:1446022310376243311>", "<a:rsl_flowers:1446022419209785346>", "<a:rsl_flowers:1446022244546510869>", "<a:2pinkflow:1444012491641192610>"],
};

/* ============================================================
 * DATA — POSITIVE MESSAGES
 * ============================================================ */

const MESSAGES = [
  "Bạn không cần phải trở nên hoàn hảo để xứng đáng được yêu thương.",
  "Có những ngày chỉ cần bạn không bỏ cuộc, thế đã là rất giỏi rồi.",
  "Bạn đã vượt qua rất nhiều thứ mà người khác không hề biết.",
  "Đôi khi sống tiếp đã là một hành động dũng cảm.",
  "Hãy tự hào vì bạn vẫn đang cố gắng, dù mệt mỏi đến đâu.",
  "Bạn không chậm, bạn chỉ đang đi theo nhịp của riêng mình.",
  "Nỗi đau hôm nay có thể trở thành sức mạnh của ngày mai.",
  "Mọi cảm xúc của bạn đều hợp lệ, kể cả khi bạn không hiểu chúng.",
  "Bạn không cần phải mạnh mẽ mọi lúc, được yếu đuối cũng không sao.",
  "Những vết thương rồi sẽ trở thành câu chuyện bạn tự hào kể lại.",
  "Bạn không bị bỏ lại phía sau, bạn chỉ đang chuẩn bị cho một bước tiến lớn hơn.",
  "Đừng đánh giá bản thân bằng những ngày tệ nhất của bạn.",
  "Có người cần nghe điều này: bạn không vô dụng, bạn đang học cách sống.",
  "Mỗi ngày bạn thức dậy là thêm một chiến thắng nhỏ.",
  "Bạn không hề kém cỏi, bạn chỉ đang ở giai đoạn khó khăn.",
  "Không ai có quyền quyết định giá trị của bạn ngoài chính bạn.",
  "Bạn xứng đáng có được những điều tốt đẹp, kể cả khi bạn chưa tin vào điều đó.",
  "Đừng sợ phải bắt đầu lại, bạn không mất đi sức mạnh của mình.",
  "Thở chậm lại, bạn không cần phải chạy nhanh hơn tất cả mọi người.",
  "Bạn là phiên bản duy nhất tồn tại trên thế giới này.",
  "Đôi khi nghỉ ngơi cũng là một phần của việc tiến lên.",
  "Những giấc mơ chưa đạt được không có nghĩa là bạn thất bại.",
  "Bạn mạnh hơn bạn nghĩ rất nhiều.",
  "Đừng ép mình phải ổn khi bạn chưa sẵn sàng.",
  "Từng bước nhỏ vẫn là đang tiến về phía trước.",
  "Bạn không bị tụt lại, bạn đang trưởng thành theo cách của mình.",
  "Đừng để những lời tiêu cực che mờ giá trị thật của bạn.",
  "Bạn đã sống sót qua 100% những ngày khó khăn trước đây.",
  "Bạn không cần phải chứng minh giá trị của mình cho bất kỳ ai.",
  "Có những điều chỉ thời gian mới có thể chữa lành.",
  "Bạn không sinh ra để sống cuộc đời của người khác.",
  "Dù hôm nay mệt mỏi, ngày mai vẫn có thể tốt hơn.",
  "Bạn không yếu đuối vì bạn cảm thấy tổn thương.",
  "Mỗi lần đứng dậy sau vấp ngã là một lần bạn mạnh hơn.",
  "Bạn không hỏng hóc, bạn chỉ đang chữa lành.",
  "Bạn xứng đáng được đối xử tử tế, kể cả từ chính bạn.",
  "Chậm lại không có nghĩa là thất bại.",
  "Có những con đường chỉ bạn mới có thể đi.",
  "Bạn không cần phải giống bất kỳ ai để trở nên đặc biệt.",
  "Bạn đã đi rất xa rồi, đừng quên nhìn lại.",
  "Có những ngày bạn chỉ cần tồn tại thôi cũng là đủ.",
  "Bạn có quyền mơ những giấc mơ lớn.",
  "Không ai thành công mà chưa từng hoài nghi chính mình.",
  "Bạn không bị lạc, bạn đang tìm đường.",
  "Bạn xứng đáng có một cuộc sống nhẹ nhàng hơn.",
  "Đừng sợ thay đổi, bạn không phải là người cũ nữa.",
];

/* ============================================================
 * COOLDOWN SYSTEM (user + channel)
 * ============================================================ */

const cooldownMap = new Map();

function isOnCooldown(userId, channelId) {
  const key = `${userId}-${channelId}`;
  const last = cooldownMap.get(key) || 0;
  return Date.now() - last < CONFIG.cooldown;
}

function setCooldown(userId, channelId) {
  const key = `${userId}-${channelId}`;
  cooldownMap.set(key, Date.now());
}

/* ============================================================
 * UTIL
 * ============================================================ */

function getRandomMessage() {
  return MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
}

function getRandomColor() {
  return CONFIG.colors[Math.floor(Math.random() * CONFIG.colors.length)];
}

function getRandomEmoji() {
  return CONFIG.emojis[Math.floor(Math.random() * CONFIG.emojis.length)];
}

/* ============================================================
 * COMMAND EXPORT
 * ============================================================ */

export default {
  name: "thongdiep",
  aliases: ["message", "positive", "vibe"],

  /**
   * @param {import("discord.js").Client} client
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(client, message, args) {
    try {
      if (isOnCooldown(message.author.id, message.channel.id)) {
        return message.reply({
          content: "⏳ Bạn hãy chờ một chút rồi hãy xin thêm thông điệp nha 💜",
        });
      }

      setCooldown(message.author.id, message.channel.id);

      const text = getRandomMessage();
      const color = getRandomColor();
      const emoji = getRandomEmoji();

      const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(`${emoji} Thông điệp dành cho bạn`)
        .setDescription(text)
        .setFooter({ text: CONFIG.footer })
        .setTimestamp();

      await message.channel.send({
        content: `${emoji} ${message.author}`,
        embeds: [embed],
      });

    } catch (err) {
      console.error("[THONGDIEP ERROR]", err);
      await message.reply("❌ Có lỗi xảy ra khi gửi thông điệp tích cực 😢");
    }
  },
};
