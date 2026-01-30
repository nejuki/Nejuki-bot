/* ===============================================================
 *  NEJUKI BOT — READY EVENT
 *  OPS GODMODE ENTERPRISE BOOT SEQUENCE
 * ---------------------------------------------------------------
 *  Discord.js v14+ | Node.js v24 | ESM
 * ===============================================================
 */

import os from "os";
import process from "process";

/* ===============================================================
 *  OPTIONAL: OPS LOGGER (nếu đã có thì import)
 * ===============================================================
 */
const OPS_LOG = global.OPS_LOG ?? {
  info: (...a) => console.log("[OPS][INFO]", ...a),
  warn: (...a) => console.warn("[OPS][WARN]", ...a),
  error: (...a) => console.error("[OPS][ERROR]", ...a),
};

/* ===============================================================
 *  READY EVENT EXPORT
 * ===============================================================
 */
export default {
  name: "clientReady",
  once: true,

  /**
   * @param {import("discord.js").Client} client
   */
  async execute(client) {

    /* ===========================================================
     *  BOOT TIMESTAMP
     * ===========================================================
     */
    const bootTime = Date.now();
    const upSince = Math.floor(client.readyTimestamp / 1000);

    /* ===========================================================
     *  SYSTEM METRICS
     * ===========================================================
     */
    const metrics = {
      guilds: client.guilds.cache.size,
      users: client.users.cache.size,
      channels: client.channels.cache.size,
      shards: client.shard?.count ?? 1,

      memory: {
        rss: (process.memoryUsage().rss / 1024 / 1024).toFixed(1),
        heap: (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1),
      },

      cpu: {
        model: os.cpus()[0].model,
        cores: os.cpus().length,
        load: os.loadavg()[0].toFixed(2),
      },

      node: process.version,
      pid: process.pid,
      platform: `${os.platform()} ${os.release()}`,
      uptime: process.uptime().toFixed(0),
    };

    /* ===========================================================
     *  OPS BOOT LOG (CONSOLE)
     * ===========================================================
     */
    console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 💗 NEJUKI BOT — OPS GODMODE ONLINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🤖 Bot        : ${client.user.tag}
 🆔 Client ID : ${client.user.id}
 🌐 Servers   : ${metrics.guilds}
 👥 Users     : ${metrics.users}
 📺 Channels  : ${metrics.channels}
 🧩 Shards    : ${metrics.shards}

 🧠 RAM       : ${metrics.memory.heap} MB (Heap)
 📦 RSS       : ${metrics.memory.rss} MB
 ⚙ CPU       : ${metrics.cpu.cores} Cores | Load ${metrics.cpu.load}
 🖥 Platform  : ${metrics.platform}
 🟢 Node.js   : ${metrics.node}
 ⏱ Uptime    : ${metrics.uptime}s
 🕒 Ready At  : <t:${upSince}:F>
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    `);

    /* ===========================================================
     *  OPS STRUCTURED LOG (FILE / JSON)
     * ===========================================================
     */
    OPS_LOG.info("BOOT", "Client ready", {
      bot: client.user.tag,
      id: client.user.id,
      metrics,
      readyAt: client.readyTimestamp,
    });

    /* ===========================================================
     *  HEALTH GUARD — MEMORY WATCH
     * ===========================================================
     */
    setInterval(() => {
      const heap = process.memoryUsage().heapUsed / 1024 / 1024;

      if (heap > 512) {
        OPS_LOG.warn("HEALTH", "High memory usage detected", {
          heapMB: heap.toFixed(1),
        });
      }
    }, 60_000);

    /* ===========================================================
     *  WATCHDOG — EVENT LOOP LAG
     * ===========================================================
     */
    let last = Date.now();
    setInterval(() => {
      const now = Date.now();
      const lag = now - last - 1000;
      last = now;

      if (lag > 1500) {
        OPS_LOG.warn("WATCHDOG", "Event loop lag detected", {
          lagMs: lag,
        });
      }
    }, 1000);

    /* ===========================================================
     *  STATUS ROTATION
     * ===========================================================
     */
    const statuses = [
      { name: "🎟 Nejuki Ticket System", type: 0 },
      { name: "💗 OPS GODMODE ONLINE", type: 0 },
      { name: `🌐 ${metrics.guilds} servers`, type: 3 },
    ];

    let i = 0;
    setInterval(() => {
      client.user.setPresence({
        activities: [statuses[i % statuses.length]],
        status: "online",
      });
      i++;
    }, 30_000);
  },
};
