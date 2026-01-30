/* ============================================================
 *  OPS GODMODE — READY EVENT
 *  Discord.js v14+ | Future v15 Safe
 * ============================================================ */

import { Events } from "discord.js";
import os from "os";
import process from "process";

export default {
  name: Events.ClientReady,
  once: true,

  async execute(client) {
    const start = Date.now();

    /* ================= SYSTEM INFO ================= */
    const memory = process.memoryUsage();
    const ramMB = (memory.rss / 1024 / 1024).toFixed(1);
    const cpu = os.loadavg()[0].toFixed(2);

    /* ================= BOT INFO ================= */
    const guilds = client.guilds.cache.size;
    const users = client.users.cache.size;
    const channels = client.channels.cache.size;

    /* ================= CONSOLE ================= */
    console.clear();
    console.log(`
 ███╗   ██╗███████╗     ██╗██╗   ██╗██╗  ██╗██╗
 ████╗  ██║██╔════╝     ██║██║   ██║██║ ██╔╝██║
 ██╔██╗ ██║█████╗       ██║██║   ██║█████╔╝ ██║
 ██║╚██╗██║██╔══╝  ██   ██║██║   ██║██╔═██╗ ██║
 ██║ ╚████║███████╗╚█████╔╝╚██████╔╝██║  ██╗██║
 ╚═╝  ╚═══╝╚══════╝ ╚════╝  ╚═════╝ ╚═╝  ╚═╝╚═╝

 [OPS] GODMODE SYSTEM ONLINE
 ------------------------------------------------
 🤖 Bot       : ${client.user.tag}
 🆔 ID        : ${client.user.id}
 🌐 Guilds   : ${guilds}
 👥 Users    : ${users}
 📡 Channels : ${channels}
 ------------------------------------------------
 💾 RAM       : ${ramMB} MB
 🧠 CPU Load : ${cpu}
 ⏱️  Startup  : ${Date.now() - start}ms
 ------------------------------------------------
 ⚡ STATUS    : FULL OPERATIONAL
`);

    /* ================= PRESENCE ================= */
    client.user.setPresence({
      activities: [
        {
          name: "OPS GODMODE | /ticket",
          type: 3,
        },
      ],
      status: "online",
    });

    /* ================= HEALTH PING ================= */
    setInterval(() => {
      const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
      console.log(
        `${new Date().toLocaleTimeString()} SYS     [STAT] RAM ${mem}MB | Guilds ${client.guilds.cache.size}`
      );
    }, 60_000);
  },
};
