import {
  EmbedBuilder,
  AttachmentBuilder,
  codeBlock
} from "discord.js";
import fs from "fs";
import path from "path";

/* ======================================================
   CONFIG
====================================================== */

const REPORT_DIR = "./bugcode-reports";
const MAX_FILE_SIZE = 800_000; // 800KB
const SUPPORTED_EXT = ["js", "ts", "json", "py", "java", "c", "cpp"];

if (!fs.existsSync(REPORT_DIR)) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
}

/* ======================================================
   SAFE SEND
====================================================== */

async function safeSend(message, payload) {
  if (!message?.channel?.send) return null;
  try {
    return await message.channel.send(payload);
  } catch {
    return null;
  }
}

/* ======================================================
   FILE READER
====================================================== */

async function readCode(message, args) {
  // 1. Code block
  const block = message.content.match(/```[\s\S]*?\n([\s\S]*?)```/);
  if (block) return { source: "codeblock", content: block[1] };

  // 2. Attachment
  if (message.attachments?.size) {
    const file = [...message.attachments.values()][0];
    const ext = path.extname(file.name).slice(1).toLowerCase();

    if (!SUPPORTED_EXT.includes(ext)) {
      throw new Error(`Unsupported file type: .${ext}`);
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error("File quá lớn");
    }

    const res = await fetch(file.url);
    const text = await res.text();

    return { source: file.name, content: text };
  }

  // 3. Local file
  if (args[0] && fs.existsSync(args[0])) {
    return {
      source: args[0],
      content: fs.readFileSync(args[0], "utf8")
    };
  }

  return null;
}

/* ======================================================
   ANALYZER CORE
====================================================== */

function analyzeCode(code) {
  const lines = code.split("\n");
  const issues = [];

  const push = (level, line, title, detail, fix) => {
    issues.push({ level, line, title, detail, fix });
  };

  lines.forEach((line, i) => {
    const ln = i + 1;

    // Discord.js misuse
    if (/message\.reply\(/.test(line)) {
      push(
        "ERROR",
        ln,
        "Invalid reply usage",
        "message.reply() không đảm bảo tồn tại trong v14+",
        "Dùng message.channel.send()"
      );
    }

    if (/client\.on\(["']ready["']/.test(line)) {
      push(
        "WARN",
        ln,
        "Ready listener duplication",
        "Dùng client.on('ready') có thể gây leak khi reload",
        "Đổi thành client.once('ready')"
      );
    }

    // Await missing
    if (/\.then\(/.test(line) && !code.includes(".catch(")) {
      push(
        "WARN",
        ln,
        "Unhandled Promise",
        "Promise không có .catch() → dễ crash",
        "Thêm .catch(err => …)"
      );
    }

    if (/async /.test(line) && !code.includes("await")) {
      push(
        "INFO",
        ln,
        "Async without await",
        "Hàm async nhưng không await",
        "Cân nhắc bỏ async hoặc thêm await"
      );
    }

    // Memory leaks
    if (/setInterval\(/.test(line) && !code.includes("clearInterval")) {
      push(
        "WARN",
        ln,
        "Interval leak",
        "setInterval không được clear → memory leak",
        "Lưu ID interval và clearInterval()"
      );
    }

    if (/addEventListener\(/.test(line)) {
      push(
        "WARN",
        ln,
        "Event listener leak",
        "addEventListener không remove",
        "Dùng removeEventListener khi unload"
      );
    }

    // Node / ESM issues
    if (/import\.cache/.test(line)) {
      push(
        "ERROR",
        ln,
        "Invalid ESM cache usage",
        "import.cache KHÔNG tồn tại trong Node ESM",
        "Dùng dynamic import với query string"
      );
    }

    // Blocking
    if (/fs\.readFileSync/.test(line)) {
      push(
        "INFO",
        ln,
        "Blocking IO",
        "readFileSync block event loop",
        "Dùng fs.promises.readFile"
      );
    }
  });

  return issues;
}

/* ======================================================
   REPORT EXPORT
====================================================== */

function exportReport(source, issues) {
  const fileName = `bugcode-${Date.now()}.txt`;
  const filePath = path.join(REPORT_DIR, fileName);

  let out = `BUGCODE ANALYSIS REPORT\n`;
  out += `Source: ${source}\n`;
  out += `Time: ${new Date().toISOString()}\n`;
  out += `Issues: ${issues.length}\n`;
  out += `========================================\n\n`;

  if (!issues.length) {
    out += "✅ No issues detected\n";
  } else {
    issues.forEach((i, idx) => {
      out += `${idx + 1}. [${i.level}] Line ${i.line}\n`;
      out += `   ${i.title}\n`;
      out += `   ${i.detail}\n`;
      if (i.fix) out += `   Fix: ${i.fix}\n`;
      out += "\n";
    });
  }

  fs.writeFileSync(filePath, out);
  return filePath;
}

/* ======================================================
   COMMAND EXPORT
====================================================== */

export default {
  name: "bugcode",
  aliases: ["bg"],
  description: "Professional static code analyzer",

  async execute(message, args) {
    try {
      const input = await readCode(message, args);
      if (!input) {
        return safeSend(message, {
          embeds: [
            new EmbedBuilder()
              .setColor(0xffc107)
              .setDescription("⚠ Không có code hoặc file để phân tích")
          ]
        });
      }

      const issues = analyzeCode(input.content);
      const report = exportReport(input.source, issues);

      const embed = new EmbedBuilder()
        .setColor(
          issues.some(i => i.level === "ERROR")
            ? 0xed4245
            : issues.some(i => i.level === "WARN")
            ? 0xffc107
            : 0x57f287
        )
        .setTitle("🐞 BUGCODE ANALYSIS")
        .addFields(
          { name: "Source", value: input.source, inline: true },
          { name: "Issues", value: String(issues.length), inline: true }
        )
        .setFooter({ text: "Nejuki • Static Analyzer" });

      await safeSend(message, {
        embeds: [embed],
        files: [new AttachmentBuilder(report)]
      });

    } catch (err) {
      await safeSend(message, {
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle("❌ BUGCODE ERROR")
            .setDescription(codeBlock(err.message))
        ]
      });
    }
  }
};
