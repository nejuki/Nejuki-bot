import { Events } from "discord.js";

export default {
  name: Events.MessageCreate,

  async execute(message) {
    const client = message.client;
    const prefix = process.env.PREFIX || "nej!";

    if (message.author.bot) return;
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const name = args.shift()?.toLowerCase();
    if (!name) return;

    const command = client.prefix.get(name);
    if (!command) return;

    try {
      await command.run(client, message, args);
    } catch (e) {
      console.error(`[PREFIX ERROR] ${name}`, e);
    }
  },
};
