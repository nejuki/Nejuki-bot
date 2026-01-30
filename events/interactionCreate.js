import { Events, InteractionType, MessageFlags } from "discord.js";

export default {
  name: Events.InteractionCreate,

  async execute(interaction) {
    const client = interaction.client;

    try {
      /* =============================
         SLASH COMMAND
      ============================== */
      if (interaction.isChatInputCommand()) {
        const command = client.slash.get(interaction.commandName);
        if (!command) return;

        await command.run(interaction, client);
        return;
      }

      /* =============================
         AUTOCOMPLETE
      ============================== */
      if (interaction.type === InteractionType.ApplicationCommandAutocomplete) {
        const command = client.slash.get(interaction.commandName);
        if (!command?.autocomplete) return;

        await command.autocomplete(interaction, client);
        return;
      }

      /* =============================
         BUTTON
      ============================== */
      if (interaction.isButton()) {
        // xử lý trong command / router riêng
        return;
      }

      /* =============================
         MODAL
      ============================== */
      if (interaction.isModalSubmit()) {
        // xử lý trong command
        return;
      }

    } catch (error) {
      console.error("[interactionCreate ERROR]", error);

      if (!interaction.deferred && !interaction.replied) {
        try {
          await interaction.reply({
            content: "❌ Đã xảy ra lỗi khi xử lý tương tác.",
            flags: MessageFlags.Ephemeral,
          });
        } catch {}
      }
    }
  },
};
