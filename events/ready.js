import { EmbedBuilder } from "discord.js";
import { loadGiveaways, saveGiveaways } from "../utils/giveawayStore.js";

function pickWinners(arr, count) {
  return [...arr].sort(() => 0.5 - Math.random()).slice(0, count);
}

export default {
  name: "ready",
  once: true,
  async execute(client) {
    console.log("🎁 Giveaway Nejuki system online");

    setInterval(async () => {
      const db = loadGiveaways();

      for (const id in db) {
        const g = db[id];
        if (g.ended || Date.now() < g.endAt) continue;

        g.ended = true;
        saveGiveaways(db);

        const channel = await client.channels.fetch(g.channelId).catch(() => null);
        if (!channel) continue;

        const msg = await channel.messages.fetch(g.messageId).catch(() => null);
        if (!msg) continue;

        const winners = pickWinners(g.participants, g.winners);

        const endEmbed = EmbedBuilder.from(msg.embeds[0])
          .setColor("#2ecc71")
          .setTitle("<a:9_bfly9rainbow:1443420424749715557> GIVEAWAY ĐÃ KẾT THÚC <a:9_bfly9rainbow:1443420424749715557>")
          .addFields({
            name: "<a:zz_gws_yellow:1447621411094134938> Người chiến thắng",
            value: winners.length
              ? winners.map(id => `<@${id}>`).join(", ")
              : "Không có người tham gia hợp lệ"
          })
          .setTimestamp();

        await msg.edit({ embeds: [endEmbed] });

        for (const uid of winners) {
          const user = await client.users.fetch(uid).catch(() => null);
          if (!user) continue;

          user.send({
            embeds: [
              new EmbedBuilder()
                .setColor("#f1c40f")
                .setTitle("<a:zz_gws_yellow:1447621411094134938> Chúc mừng bạn đã chiến thắng!")
                .setDescription(`Bạn đã thắng giveaway **${g.prize}**`)
                .setThumbnail(client.user.displayAvatarURL())
                .setTimestamp()
                .setFooter({
                  text: `Giveaway Nejuki • ${channel.guild.name}`,
                  iconURL: channel.guild.iconURL()
                })
            ]
          }).catch(() => {});
        }
      }
    }, 10_000);
  }
};
