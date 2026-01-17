import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const CONFIG = {
  cooldown: 5000, // 5s / user
  color: 0x1abc9c,
  footer: "Nejuki • Suy tư • Hãy để tâm trí lắng lại",
};

const cooldownMap = new Map();

/* ============================================================
 * DATA — CÂU NÓI SÂU SẮC
 * Thêm thoải mái, càng nhiều câu càng hay
 * ============================================================ */

const SAYINGS = [
  "Cuộc đời không phải lúc nào cũng công bằng, nhưng mỗi trải nghiệm đều có giá trị riêng.",
  "Đôi khi im lặng là cách duy nhất để nghe chính bản thân mình.",
  "Thành công không phải là đích đến, mà là quá trình bạn trưởng thành.",
  "Những gì bạn bỏ lỡ hôm nay có thể là bài học cho ngày mai.",
  "Không ai có thể sống cuộc đời của bạn, vì vậy đừng để người khác quyết định giá trị bạn.",
  "Có những vết thương không bao giờ nhìn thấy, nhưng chúng định hình con người bạn.",
  "Hạnh phúc không phải là có tất cả, mà là biết đủ.",
  "Người khác không thể làm bạn tổn thương nếu bạn không cho phép.",
  "Càng đi xa, bạn càng hiểu rằng đơn giản mới là đẹp.",
  "Mỗi lựa chọn bạn đưa ra đều tạo ra con đường mới, hãy đi chậm nhưng chắc.",
  "Thời gian chữa lành tất cả, nhưng cũng dạy bạn giá trị của từng khoảnh khắc.",
  "Đôi khi buông bỏ là cách mạnh mẽ nhất để tiến lên.",
  "Bạn không thể thay đổi quá khứ, nhưng có thể học cách sống tốt hơn từ nó.",
  "Những suy nghĩ tăm tối cũng có giá trị nếu bạn biết nhìn nhận chúng.",
  "Điều quan trọng không phải là bạn thất bại bao nhiêu lần, mà là bạn học được gì từ mỗi lần thất bại.",
  "Một tâm hồn bình yên không phải là không có sóng gió, mà là biết vượt qua chúng.",
  "Suy tư không phải là yếu đuối, mà là dấu hiệu của sự trưởng thành.",
  "Thế giới ngoài kia không ngừng thay đổi, hãy tìm sự ổn định trong tâm hồn bạn.",
  "Người ta nhớ về những điều nhỏ nhặt hơn là những điều to tát.",
  "Bạn là người duy nhất chịu trách nhiệm với chính cảm xúc của mình.",
  "Hạnh phúc thật sự đến khi bạn buông bỏ những điều bạn không thể kiểm soát.",
  "Mỗi ngày trôi qua là một cơ hội để trở thành phiên bản tốt hơn.",
  "Đôi khi những câu trả lời bạn cần chỉ nằm trong im lặng.",
  "Cảm xúc là thước đo của bạn đối với thế giới, đừng bỏ qua chúng.",
  "Người mạnh không phải là người không bao giờ sợ, mà là người vẫn bước tiếp dù sợ.",
  "Chỉ cần một thay đổi nhỏ trong suy nghĩ có thể thay đổi cả cuộc đời bạn.",
  "Thời gian sẽ chỉ ra ai thực sự quan tâm và ai chỉ đi ngang đời bạn.",
  "Không phải mọi nỗi đau đều cần được giải thích, nhưng đều có giá trị.",
  "Đôi khi đứng yên là cách tốt nhất để tiến về phía trước.",
  "Cách bạn nhìn thế giới sẽ quyết định cách thế giới nhìn bạn.",
  "Đừng vội vàng đánh giá một con đường, hãy trải nghiệm từng bước đi.",
  "Thế giới luôn thay đổi, nhưng bản thân bạn có thể tìm thấy sự ổn định.",
  "Những câu chuyện hay nhất không phải lúc nào cũng được kể bằng lời.",
  "Suy tư là cách bạn kết nối với chính bản thân.",
  "Càng hiểu nhiều về người khác, bạn càng hiểu rõ về mình.",
  "Mỗi vết sẹo đều kể một câu chuyện, đừng xấu hổ vì chúng.",
  "Không có gì là vĩnh viễn, vì vậy hãy trân trọng từng khoảnh khắc.",
  "Cuộc đời là nghệ thuật cân bằng giữa giữ và buông.",
  "Thành công lớn nhất là học cách chấp nhận chính mình.",
  "Thế giới không nợ bạn gì, nhưng bạn có thể nợ chính mình sự chân thành.",
  "Đôi khi đứng một mình là cách duy nhất để tìm thấy chính mình.",
  "Những suy nghĩ lớn lao bắt đầu từ những câu hỏi nhỏ.",
  "Không ai có thể sống hộ bạn, vì vậy hãy sống thật với chính mình.",
  "Mỗi cơn bão đi qua đều để lại sự bình yên.",
  "Người ta thường quên những gì bạn nói, nhưng không quên cách bạn khiến họ cảm nhận.",
  "Đôi khi chính im lặng là câu trả lời rõ ràng nhất.",
  "Nhìn lại quá khứ để học hỏi, nhưng đừng để nó ràng buộc bạn.",
  "Bạn không thể kiểm soát mọi thứ, nhưng bạn có thể kiểm soát cách bạn phản ứng.",
];

/* ============================================================
 * UTIL
 * ============================================================ */

function getRandomSaying() {
  return SAYINGS[Math.floor(Math.random() * SAYINGS.length)];
}

function isOnCooldown(userId) {
  const last = cooldownMap.get(userId) || 0;
  return Date.now() - last < CONFIG.cooldown;
}

function setCooldown(userId) {
  cooldownMap.set(userId, Date.now());
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "suytu",
  aliases: ["think", "reflect", "triethoc"],

  /**
   * @param {import("discord.js").Client} client
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (isOnCooldown(message.author.id)) {
        return message.reply("⏳ Khoan đã… hãy suy tư chút trước khi xin câu mới 😌");
      }

      setCooldown(message.author.id);

      const text = getRandomSaying();

      const embed = new EmbedBuilder()
        .setColor(CONFIG.color)
        .setTitle("💭 Suy tư dành cho bạn")
        .setDescription(text)
        .setFooter({ text: CONFIG.footer })
        .setTimestamp();

      await message.channel.send({
        content: `${message.author}`,
        embeds: [embed],
      });

    } catch (err) {
      console.error("[SUYTU ERROR]", err);
      try {
        await message.reply("❌ Có lỗi xảy ra khi gửi câu nói suy tư.");
      } catch {}
    }
  },
};
