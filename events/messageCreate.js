import {
  Events,
  PermissionFlagsBits
} from "discord.js";

/* ======================================================
   SAFE IMPORT (KHÔNG TỒN TẠI CŨNG KHÔNG LỖI)
====================================================== */
let RelayState, handleRelay;
let AutoResponder;
let PrefixCommands;

try {
  ({ RelayState, handleRelay } = await import("../core/relayCore.js"));
} catch {}

try {
  ({ AutoResponder } = await import("../core/autoresponderCore.js"));
} catch {}

try {
  ({ PrefixCommands } = await import("../core/prefixCore.js"));
} catch {}

/* ======================================================
   UTILS
====================================================== */
function isWebhook(message) {
  return Boolean(message.webhookId);
}

function hasContent(message) {
  return (
    message.content?.trim() ||
    message.embeds?.length ||
    message.attachments?.size
  );
}

/* ======================================================
   EVENT EXPORT
====================================================== */
export default {
  name: Events.MessageCreate,

  async execute(message, client) {
    try {
      /* ----------------------------------------------
         GLOBAL FILTER
      ---------------------------------------------- */
      if (!message) return;
      if (!message.guild) return;
      if (message.author?.bot) return;
      if (isWebhook(message)) return;
      if (!hasContent(message)) return;

      /* ----------------------------------------------
         1️⃣ RELAY (TỰ ĐỘNG)
      ---------------------------------------------- */
      if (
        RelayState?.active &&
        message.channel.id === RelayState.sourceChannelId
      ) {
        await handleRelay(message, client);
      }

      /* ----------------------------------------------
         2️⃣ AUTO RESPONDER
      ---------------------------------------------- */
      if (AutoResponder?.enabled) {
        await AutoResponder.process(message);
      }

      /* ----------------------------------------------
         3️⃣ PREFIX COMMAND
      ---------------------------------------------- */
      if (PrefixCommands?.enabled) {
        await PrefixCommands.handle(message, client);
      }

    } catch (err) {
      console.error("[MESSAGE_CREATE CORE ERROR]", err);
    }
  }
};
