import { loadGiveaways, saveGiveaways } from "../utils/giveawayStore.js";

export default {
  name: "messageReactionAdd",
  async execute(reaction, user) {
    if (user.bot) return;
    if (reaction.partial) await reaction.fetch();

    const db = loadGiveaways();
    const g = db[reaction.message.id];
    if (!g || g.ended) return;
    if (reaction.emoji.name !== g.emoji) return;

    if (!g.participants.includes(user.id)) {
      g.participants.push(user.id);
      saveGiveaways(db);
    }
  }
};
