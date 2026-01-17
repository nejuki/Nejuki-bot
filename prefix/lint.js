// prefix/lint.js
import fs from "fs";
import path from "path";
import hljs from "highlight.js";
import { EmbedBuilder } from "discord.js";

const COLORS = {
  ERROR: 0xed4245,
  WARNING: 0xfaa61a,
  INFO: 0x5865f2,
  SUCCESS: 0x57f287,
};

function analyzeCode(code) {
  const issues = [];

  // 1️⃣ Check cú pháp JS/TS
  try {
    new Function(code);
  } catch (err) {
    issues.push({
      level: "ERROR",
      message: "Lỗi cú pháp JavaScript",
      detail: err.message,
      fix: "Kiểm tra dấu ngoặc, dấu ; hoặc cấu trúc hàm.",
    });
  }

  // 2️⃣ Rule: var
  if (/\bvar\b/.test(code)) {
    issues.push({
      level: "WARNING",
      message: "Sử dụng `var`",
      detail: "`var` có scope không an toàn.",
      fix: "Thay `var` bằng `let` hoặc `const`.",
      patch: code.replace(/\bvar\b/g, "let"),
    });
  }

  // 3️⃣ Rule: ==
  if (/[^=]==[^=]/.test(code)) {
    issues.push({
      level: "WARNING",
      message: "So sánh lỏng `==`",
      detail: "Có thể gây bug do ép kiểu.",
      fix: "Dùng `===` thay cho `==`.",
      patch: code.replace(/([^=])==([^=])/g, "$1===$2"),
    });
  }

  // 4️⃣ Rule: console.log
  if (/console\.log/.test(code)) {
    issues.push({
      level: "INFO",
      message: "console.log trong code",
      detail: "Không nên để log debug trong production.",
      fix: "Xóa hoặc thay bằng logger chuyên dụng.",
    });
  }

  // 5️⃣ Rule: thiếu ;
  if (/[^;\s]\n/.test(code)) {
    issues.push({
      level: "INFO",
      message: "Có thể thiếu dấu ;",
      detail: "JS cho phép ASI nhưng không khuyến nghị.",
      fix: "Thêm `;` để code rõ ràng hơn.",
    });
  }

  return issues;
}

export default {
  name: "lint",
  aliases: ["ln"],
  description: "Lint & phân tích code JS/TS theo phong cách ESLint",

  async execute(message, args) {
    try {
      if (!message?.channel) return;

      const filePath = args[0];
      if (!filePath)
        return message.channel.send("❌ Vui lòng nhập đường dẫn file.");

      if (!fs.existsSync(filePath))
        return message.channel.send(`❌ Không tìm thấy file: \`${filePath}\``);

      const ext = path.extname(filePath);
      if (![".js", ".ts"].includes(ext))
        return message.channel.send("⚠️ Hiện chỉ hỗ trợ JS / TS.");

      const code = fs.readFileSync(filePath, "utf-8");
      const issues = analyzeCode(code);

      // ================= EMBED TỔNG QUAN =================
      const summaryEmbed = new EmbedBuilder()
        .setTitle("🧪 Báo cáo Lint (ESLint Style)")
        .setColor(
          issues.some((i) => i.level === "ERROR")
            ? COLORS.ERROR
            : issues.length
            ? COLORS.WARNING
            : COLORS.SUCCESS
        )
        .addFields(
          { name: "📄 File", value: `\`${filePath}\`` },
          { name: "📊 Tổng lỗi", value: `${issues.length}`, inline: true },
          {
            name: "🚨 Error",
            value: `${issues.filter((i) => i.level === "ERROR").length}`,
            inline: true,
          },
          {
            name: "⚠️ Warning",
            value: `${issues.filter((i) => i.level === "WARNING").length}`,
            inline: true,
          }
        )
        .setFooter({ text: "Nejuki • Lint Engine" })
        .setTimestamp();

      await message.channel.send({ embeds: [summaryEmbed] });

      // ================= EMBED CHI TIẾT =================
      for (const issue of issues) {
        const embed = new EmbedBuilder()
          .setTitle(
            issue.level === "ERROR"
              ? "❌ ERROR"
              : issue.level === "WARNING"
              ? "⚠️ WARNING"
              : "ℹ️ INFO"
          )
          .setColor(COLORS[issue.level])
          .addFields(
            { name: "Mô tả", value: issue.message },
            { name: "Chi tiết", value: issue.detail || "—" },
            { name: "Gợi ý sửa", value: issue.fix || "—" }
          )
          .setFooter({ text: "Nejuki • Code Quality" })
          .setTimestamp();

        await message.channel.send({ embeds: [embed] });

        // ================= PATCH GỢI Ý =================
        if (issue.patch) {
          const highlighted = hljs.highlightAuto(issue.patch.slice(0, 3500)).value;
          const patchEmbed = new EmbedBuilder()
            .setTitle("🩹 Gợi ý Patch (KHÔNG tự ghi file)")
            .setColor(COLORS.INFO)
            .setDescription(`\`\`\`js\n${highlighted}\n\`\`\``)
            .setFooter({ text: "Nejuki • Suggested Patch" });

          await message.channel.send({ embeds: [patchEmbed] });
        }
      }

      if (!issues.length) {
        await message.channel.send(
          "✅ Code sạch, không phát hiện lỗi đáng chú ý."
        );
      }
    } catch (err) {
      console.error("[lint ERROR]", err);
      if (message?.channel) {
        await message.channel.send(
          `❌ Lỗi khi lint file:\n\`${err.message}\``
        );
      }
    }
  },
};
