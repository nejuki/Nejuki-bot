import fs from "fs";
import path from "path";
import chalk from "chalk";

/* ============================================================
 * CONFIG
 * ============================================================ */

const LOG_DIR = path.resolve("logs");
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR);

/* ============================================================
 * HELPERS
 * ============================================================ */

function getDate() {
  return new Date().toISOString().split("T")[0];
}

function getTime() {
  return new Date().toLocaleTimeString("vi-VN");
}

function writeFile(level, message) {
  const file = path.join(LOG_DIR, `${getDate()}.log`);
  fs.appendFileSync(
    file,
    `[${getTime()}] [${level}] ${message}\n`,
    "utf8"
  );
}

/* ============================================================
 * LOGGER CORE
 * ============================================================ */

class Logger {
  constructor(client) {
    this.client = client;
  }

  async sendDiscord(level, message) {
    const channelId = process.env.CHANNEL_ID_LOG;
    if (!channelId || !this.client?.channels) return;

    try {
      const channel = await this.client.channels.fetch(channelId);
      if (!channel) return;

      await channel.send({
        content:
          `**[${level}]**\n` +
          "```" +
          message.slice(0, 1900) +
          "```",
      });
    } catch {
      /* silent */
    }
  }

  info(message) {
    console.log(
      chalk.cyan(`[INFO ${getTime()}]`) + " " + message
    );
    writeFile("INFO", message);
  }

  warn(message) {
    console.warn(
      chalk.yellow(`[WARN ${getTime()}]`) + " " + message
    );
    writeFile("WARN", message);
    this.sendDiscord("WARN", message);
  }

  error(message, error = null) {
    console.error(
      chalk.red(`[ERROR ${getTime()}]`) + " " + message
    );

    if (error?.stack) {
      console.error(chalk.gray(error.stack));
      writeFile("ERROR", `${message}\n${error.stack}`);
      this.sendDiscord("ERROR", `${message}\n${error.stack}`);
    } else {
      writeFile("ERROR", message);
      this.sendDiscord("ERROR", message);
    }
  }
}

export default Logger;
