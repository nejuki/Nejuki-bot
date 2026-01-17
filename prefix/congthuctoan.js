import { EmbedBuilder } from "discord.js";

/* ============================================================
 * CONFIG
 * ============================================================ */

const CONFIG = {
  cooldown: 5000, // 5s / user
  color: 0x3498db,
  footer: "Nejuki • Công thức toán học ngẫu nhiên",
};

const cooldown = new Map();

/* ============================================================
 * DATA — CÔNG THỨC TOÁN
 * Có thể thêm rất nhiều nữa
 * ============================================================ */

const FORMULAS = [
  // ===== ĐẠI SỐ =====
  { title: "Bình phương tổng", formula: "(a + b)² = a² + 2ab + b²", desc: "Khai triển bình phương của tổng.", field: "Đại số" },
  { title: "Bình phương hiệu", formula: "(a − b)² = a² − 2ab + b²", desc: "Khai triển bình phương của hiệu.", field: "Đại số" },
  { title: "Hiệu hai bình phương", formula: "a² − b² = (a − b)(a + b)", desc: "Phân tích hiệu hai bình phương.", field: "Đại số" },
  { title: "Lập phương tổng", formula: "(a+b)³ = a³ + 3a²b + 3ab² + b³", desc: "Khai triển lập phương tổng.", field: "Đại số" },
  { title: "Lập phương hiệu", formula: "(a−b)³ = a³ − 3a²b + 3ab² − b³", desc: "Khai triển lập phương hiệu.", field: "Đại số" },
  { title: "Nghiệm PT bậc 1", formula: "ax + b = 0 → x = −b/a", desc: "Giải phương trình bậc nhất.", field: "Đại số" },
  { title: "Nghiệm PT bậc 2", formula: "x = (−b ± √(b²−4ac)) / 2a", desc: "Công thức nghiệm tổng quát.", field: "Đại số" },
  { title: "Delta", formula: "Δ = b² − 4ac", desc: "Biệt thức phương trình bậc 2.", field: "Đại số" },

  // ===== HÌNH HỌC =====
  { title: "Pythagore", formula: "a² + b² = c²", desc: "Trong tam giác vuông.", field: "Hình học" },
  { title: "Diện tích tam giác", formula: "S = 1/2 · a · h", desc: "Tính theo đáy và chiều cao.", field: "Hình học" },
  { title: "Heron", formula: "S = √[p(p−a)(p−b)(p−c)]", desc: "Diện tích tam giác theo 3 cạnh.", field: "Hình học" },
  { title: "Hình tròn", formula: "S = πr²", desc: "Diện tích hình tròn.", field: "Hình học" },
  { title: "Chu vi tròn", formula: "C = 2πr", desc: "Chu vi hình tròn.", field: "Hình học" },
  { title: "Hình hộp chữ nhật", formula: "V = a·b·c", desc: "Thể tích hình hộp.", field: "Hình học" },
  { title: "Hình cầu", formula: "V = 4/3·πr³", desc: "Thể tích hình cầu.", field: "Hình học" },

  // ===== LƯỢNG GIÁC =====
  { title: "Hệ thức cơ bản", formula: "sin²x + cos²x = 1", desc: "Công thức nền tảng.", field: "Lượng giác" },
  { title: "tan", formula: "tan x = sin x / cos x", desc: "Định nghĩa tang.", field: "Lượng giác" },
  { title: "sin cộng", formula: "sin(a+b)=sin a cos b + cos a sin b", desc: "Công thức cộng sin.", field: "Lượng giác" },
  { title: "cos cộng", formula: "cos(a+b)=cos a cos b − sin a sin b", desc: "Công thức cộng cos.", field: "Lượng giác" },
  { title: "Nhân đôi", formula: "sin2x = 2sinx cosx", desc: "Công thức nhân đôi.", field: "Lượng giác" },

  // ===== GIẢI TÍCH =====
  { title: "Đạo hàm", formula: "(xⁿ)' = n·xⁿ⁻¹", desc: "Quy tắc đạo hàm lũy thừa.", field: "Giải tích" },
  { title: "Đạo hàm e^x", formula: "(e^x)' = e^x", desc: "Đạo hàm hàm mũ.", field: "Giải tích" },
  { title: "Đạo hàm ln", formula: "(ln x)' = 1/x", desc: "Đạo hàm log tự nhiên.", field: "Giải tích" },
  { title: "Tích phân", formula: "∫ xⁿ dx = xⁿ⁺¹/(n+1)+C", desc: "Công thức tích phân cơ bản.", field: "Giải tích" },

  // ===== LOG =====
  { title: "Log tích", formula: "log(xy)=logx+logy", desc: "Quy tắc log.", field: "Logarit" },
  { title: "Log thương", formula: "log(x/y)=logx−logy", desc: "Quy tắc log.", field: "Logarit" },
  { title: "Đổi cơ số", formula: "logₐb = log b / log a", desc: "Đổi cơ số log.", field: "Logarit" },

  // ===== VECTOR =====
  { title: "Độ dài vector", formula: "|a| = √(x² + y²)", desc: "Độ dài vector phẳng.", field: "Vector" },
  { title: "Tích vô hướng", formula: "a·b = |a||b|cosθ", desc: "Tính góc giữa 2 vector.", field: "Vector" },

  // ===== XÁC SUẤT =====
  { title: "Tổ hợp", formula: "C(n,k) = n! / (k!(n−k)!)", desc: "Chọn k phần tử.", field: "Xác suất" },
  { title: "Chỉnh hợp", formula: "A(n,k) = n!/(n−k)!", desc: "Sắp xếp k phần tử.", field: "Xác suất" },
  { title: "Xác suất", formula: "P(A)=n(A)/n(Ω)", desc: "Xác suất cổ điển.", field: "Xác suất" },

  // ===== THỐNG KÊ =====
  { title: "Trung bình", formula: "x̄ = (x₁+...+xₙ)/n", desc: "Giá trị trung bình.", field: "Thống kê" },
  { title: "Phương sai", formula: "S² = Σ(x−x̄)² / n", desc: "Độ phân tán dữ liệu.", field: "Thống kê" },
];

/* ============================================================
 * UTIL
 * ============================================================ */

function pickRandom() {
  return FORMULAS[Math.floor(Math.random() * FORMULAS.length)];
}

function inCooldown(id) {
  const now = Date.now();
  const last = cooldown.get(id) || 0;
  if (now - last < CONFIG.cooldown) return true;
  cooldown.set(id, now);
  return false;
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "congthuctoan",
  aliases: ["math", "formula", "cttoan"],

  async execute(client, message, args) {
    try {
      if (!message?.channel) return;

      if (inCooldown(message.author.id)) {
        return message.reply("⏳ Từ từ thôi… để não xử lý công thức đã 😵‍💫");
      }

      const f = pickRandom();

      const embed = new EmbedBuilder()
        .setColor(CONFIG.color)
        .setTitle(`📐 ${f.title}`)
        .addFields(
          { name: "📌 Công thức", value: `\`\`\`${f.formula}\`\`\`` },
          { name: "🧠 Giải thích", value: f.desc },
          { name: "📚 Lĩnh vực", value: f.field, inline: true },
        )
        .setFooter({ text: CONFIG.footer })
        .setTimestamp();

      await message.channel.send({
        content: `${message.author}`,
        embeds: [embed],
      });

    } catch (err) {
      console.error("[CONGTHUCTOAN ERROR]", err);
      try {
        await message.reply("❌ Lỗi khi gửi công thức toán.");
      } catch {}
    }
  },
};
