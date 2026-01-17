import { EmbedBuilder } from "discord.js";

/* ============================================================
 * DATA — CÔNG THỨC HÓA HỌC NÂNG CAO (NHIỀU MẢNG)
 * ============================================================ */

const FORMULAS = [

  // ===== CƠ BẢN =====
  { cat: "Cơ bản", name: "Số mol", f: "n = m / M", note: "m: khối lượng (g), M: khối lượng mol" },
  { cat: "Cơ bản", name: "Khối lượng", f: "m = n × M", note: "" },
  { cat: "Cơ bản", name: "Nồng độ mol", f: "C = n / V", note: "V tính bằng lít" },
  { cat: "Cơ bản", name: "Nồng độ phần trăm", f: "C% = (mct / mdd) × 100%", note: "" },
  { cat: "Cơ bản", name: "Pha loãng", f: "C1V1 = C2V2", note: "" },

  // ===== KHÍ =====
  { cat: "Khí", name: "Thể tích mol", f: "V = 22.4 × n", note: "ở đktc" },
  { cat: "Khí", name: "Khí lí tưởng", f: "PV = nRT", note: "R = 0.082" },
  { cat: "Khí", name: "Tỉ khối", f: "dA/B = MA / MB", note: "" },
  { cat: "Khí", name: "Khối lượng riêng", f: "d = m / V", note: "" },

  // ===== PHẢN ỨNG =====
  { cat: "Phản ứng", name: "Hiệu suất", f: "H = (mtt / mlt) × 100%", note: "" },
  { cat: "Phản ứng", name: "Bảo toàn khối lượng", f: "∑m trước = ∑m sau", note: "" },
  { cat: "Phản ứng", name: "Bảo toàn nguyên tố", f: "∑nX trước = ∑nX sau", note: "" },

  // ===== OXI HÓA KHỬ =====
  { cat: "Oxi hóa - khử", name: "Bảo toàn electron", f: "∑e nhường = ∑e nhận", note: "" },
  { cat: "Oxi hóa - khử", name: "Số oxi hóa", f: "∑SOX = điện tích ion", note: "" },

  // ===== ĐIỆN HÓA =====
  { cat: "Điện hóa", name: "Faraday", f: "m = (A × I × t) / (n × F)", note: "F = 96500" },
  { cat: "Điện hóa", name: "Điện lượng", f: "Q = I × t", note: "" },
  { cat: "Điện hóa", name: "Mol electron", f: "n(e) = Q / F", note: "" },

  // ===== NHIỆT HÓA =====
  { cat: "Nhiệt hóa", name: "Nhiệt lượng", f: "Q = m × c × ΔT", note: "" },
  { cat: "Nhiệt hóa", name: "Hiệu suất nhiệt", f: "H = (Qthu / Qtoàn) × 100%", note: "" },

  // ===== DUNG DỊCH NÂNG CAO =====
  { cat: "Dung dịch", name: "pH", f: "pH = -log[H+]", note: "" },
  { cat: "Dung dịch", name: "pOH", f: "pOH = -log[OH-]", note: "" },
  { cat: "Dung dịch", name: "Quan hệ pH", f: "pH + pOH = 14", note: "" },

  // ===== KẾT TỦA =====
  { cat: "Phân tích", name: "Tích số tan", f: "Ksp = [Mn+][Xn-]", note: "" },
  { cat: "Phân tích", name: "Điều kiện kết tủa", f: "Q > Ksp → kết tủa", note: "" },

  // ===== HỮU CƠ =====
  { cat: "Hữu cơ", name: "Ankan", f: "CnH2n+2", note: "" },
  { cat: "Hữu cơ", name: "Anken", f: "CnH2n", note: "" },
  { cat: "Hữu cơ", name: "Ankin", f: "CnH2n-2", note: "" },
  { cat: "Hữu cơ", name: "Ancol", f: "CnH2n+1OH", note: "" },
  { cat: "Hữu cơ", name: "Axit", f: "R–COOH", note: "" },
  { cat: "Hữu cơ", name: "Este", f: "R–COO–R'", note: "" },

  // ===== ĐỊNH LUẬT =====
  { cat: "Định luật", name: "Boyle", f: "P1V1 = P2V2", note: "" },
  { cat: "Định luật", name: "Charles", f: "V1/T1 = V2/T2", note: "" },
  { cat: "Định luật", name: "Gay-Lussac", f: "P1/T1 = P2/T2", note: "" },

];

/* ============================================================
 * UTILS
 * ============================================================ */

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/* ============================================================
 * COMMAND
 * ============================================================ */

export default {
  name: "congthuchoa",
  aliases: ["cthoa", "chem", "hoact"],

  async execute(client, message) {
    try {
      const item = pick(FORMULAS);

      const embed = new EmbedBuilder()
        .setColor(0x1abc9c)
        .setTitle("🧪 CÔNG THỨC HÓA HỌC NGẪU NHIÊN")
        .addFields(
          { name: "📚 Chủ đề", value: `**${item.cat}**`, inline: true },
          { name: "🧾 Tên công thức", value: `**${item.name}**`, inline: true },
          { name: "⚗️ Công thức", value: `\`\`\`${item.f}\`\`\`` },
          { name: "📌 Ghi chú", value: item.note || "—" }
        )
        .setFooter({
          text: "Nejuki • Chemistry System",
          iconURL: client.user.displayAvatarURL(),
        })
        .setTimestamp();

      // 👉 mention người gọi lệnh ở ngoài embed (trên embed)
      await message.channel.send({
        content: `${message.author}`,
        embeds: [embed],
      });

    } catch (err) {
      console.error("[PREFIX][CONGTHUCHOA]", err);
      try {
        await message.reply("❌ Không thể tạo công thức hóa lúc này.");
      } catch {}
    }
  },
};
