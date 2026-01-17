import { Events, InteractionType, MessageFlags } from "discord.js";

export default {
  name: Events.InteractionCreate,

  async execute(interaction, client) {
    try {
      /* =============================
         SLASH COMMAND
      ============================== */
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        // Không ACK ở đây – giao quyền cho command
        await command.execute(interaction, client);
        return;
      }

      /* =============================
         AUTOCOMPLETE
      ============================== */
      if (interaction.type === InteractionType.ApplicationCommandAutocomplete) {
        const command = client.commands.get(interaction.commandName);
        if (!command?.autocomplete) return;

        await command.autocomplete(interaction, client);
        return;
      }

      /* =============================
         BUTTON
      ============================== */
      if (interaction.isButton()) {
        // Button handler gắn trực tiếp trong command
        if (interaction.customId?.startsWith("global:")) return;

        return;
      }

      /* =============================
         MODAL
      ============================== */
      if (interaction.isModalSubmit()) {
        // Modal được xử lý trong command
        return;
      }

    } catch (error) {
      console.error("[interactionCreate ERROR]", error);

      /* =============================
         SAFE ERROR RESPONSE
      ============================== */
      if (!interaction.deferred && !interaction.replied) {
        try {
          await interaction.reply({
            content: "❌ Đã xảy ra lỗi khi xử lý tương tác.",
            flags: MessageFlags.Ephemeral
          });
        } catch (_) {}
      }
    }
  }
};
import { handleJobButtons } from "./commands/newjob.js";
await handleJobButtons(interaction);
