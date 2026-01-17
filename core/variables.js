/* ============================================================
 *  NEJUKI BOT – CORE VARIABLES
 *  Defines 110 variables, grouped by module, with descriptions
 * ============================================================ */

export const variables = [
  // ==========================
  // User module (22)
  // ==========================
  { name: "user_id", module: "User", description: "ID of the user", example: "{user.id}" },
  { name: "user_tag", module: "User", description: "User tag (username#discriminator)", example: "{user.tag}" },
  { name: "user_name", module: "User", description: "Username of user", example: "{user.username}" },
  { name: "user_createdAt", module: "User", description: "Account creation date", example: "{user.createdAt}" },
  { name: "user_avatarURL", module: "User", description: "User avatar URL", example: "{user.avatarURL}" },
  { name: "user_bot", module: "User", description: "Is user a bot?", example: "{user.bot}" },
  { name: "user_flags", module: "User", description: "User flags (badges)", example: "{user.flags}" },
  { name: "user_locale", module: "User", description: "User locale setting", example: "{user.locale}" },
  { name: "user_accentColor", module: "User", description: "User accent color", example: "{user.accentColor}" },
  { name: "user_banner", module: "User", description: "User banner URL", example: "{user.banner}" },
  { name: "user_presence_status", module: "User", description: "User presence status", example: "{user.presence.status}" },
  { name: "user_presence_activity", module: "User", description: "User current activity", example: "{user.presence.activity}" },
  { name: "user_mutualGuilds", module: "User", description: "Mutual guild count", example: "{user.mutualGuilds}" },
  { name: "user_nitro", module: "User", description: "Does user have Nitro?", example: "{user.premium}" },
  { name: "user_displayName", module: "User", description: "Display name in guild", example: "{member.displayName}" },
  { name: "user_color", module: "User", description: "Color role of member", example: "{member.displayColor}" },
  { name: "user_joinedAt", module: "User", description: "Date user joined guild", example: "{member.joinedAt}" },
  { name: "user_roles", module: "User", description: "List of user roles", example: "{member.roles.cache.map(r => r.name)}" },
  { name: "user_permissions", module: "User", description: "Permissions of user", example: "{member.permissions.toArray()}" },
  { name: "user_voice_channel", module: "User", description: "Current voice channel", example: "{member.voice.channel.name}" },
  { name: "user_tagline", module: "User", description: "Custom tagline or status", example: "{user.tagline}" },
  { name: "user_flags_raw", module: "User", description: "Raw user flags integer", example: "{user.flags.bitfield}" },

  // ==========================
  // Member module (22)
  // ==========================
  { name: "member_id", module: "Member", description: "Member ID", example: "{member.id}" },
  { name: "member_tag", module: "Member", description: "Member tag", example: "{member.user.tag}" },
  { name: "member_roles_count", module: "Member", description: "Count of member roles", example: "{member.roles.cache.size}" },
  { name: "member_joinedAt", module: "Member", description: "Member joined at", example: "{member.joinedAt}" },
  { name: "member_premiumSince", module: "Member", description: "Nitro boosting since", example: "{member.premiumSince}" },
  { name: "member_displayName", module: "Member", description: "Display name", example: "{member.displayName}" },
  { name: "member_permissions", module: "Member", description: "Member permissions", example: "{member.permissions.toArray()}" },
  { name: "member_voice_channel", module: "Member", description: "Voice channel name", example: "{member.voice.channel.name}" },
  { name: "member_color", module: "Member", description: "Highest role color", example: "{member.displayColor}" },
  { name: "member_nickname", module: "Member", description: "Guild nickname", example: "{member.nickname}" },
  { name: "member_timedOutUntil", module: "Member", description: "Timeout end date", example: "{member.communicationDisabledUntil}" },
  { name: "member_roles_list", module: "Member", description: "List of role names", example: "{member.roles.cache.map(r => r.name)}" },
  { name: "member_is_owner", module: "Member", description: "Is member guild owner?", example: "{guild.ownerId === member.id}" },
  { name: "member_is_deaf", module: "Member", description: "Is member deafened?", example: "{member.voice.deaf}" },
  { name: "member_is_mute", module: "Member", description: "Is member muted?", example: "{member.voice.mute}" },
  { name: "member_joined_timestamp", module: "Member", description: "Joined timestamp", example: "{member.joinedTimestamp}" },
  { name: "member_premium_role", module: "Member", description: "Boosting role name", example: "{member.premiumRole}" },
  { name: "member_flags", module: "Member", description: "Member flags", example: "{member.user.flags}" },
  { name: "member_avatar", module: "Member", description: "Avatar URL", example: "{member.user.avatarURL()}" },
  { name: "member_createdAt", module: "Member", description: "Account creation date", example: "{member.user.createdAt}" },
  { name: "member_last_message", module: "Member", description: "Last message content", example: "{member.lastMessage.content}" },
  { name: "member_nitro_type", module: "Member", description: "Nitro type", example: "{member.user.premiumType}" },

  // ==========================
  // Guild module (22)
  // ==========================
  { name: "guild_id", module: "Guild", description: "Guild ID", example: "{guild.id}" },
  { name: "guild_name", module: "Guild", description: "Guild name", example: "{guild.name}" },
  { name: "guild_icon", module: "Guild", description: "Guild icon URL", example: "{guild.iconURL()}" },
  { name: "guild_member_count", module: "Guild", description: "Number of members", example: "{guild.memberCount}" },
  { name: "guild_owner", module: "Guild", description: "Guild owner ID", example: "{guild.ownerId}" },
  { name: "guild_afk_channel", module: "Guild", description: "AFK channel name", example: "{guild.afkChannel?.name}" },
  { name: "guild_region", module: "Guild", description: "Guild region", example: "{guild.preferredLocale}" },
  { name: "guild_roles_count", module: "Guild", description: "Number of roles", example: "{guild.roles.cache.size}" },
  { name: "guild_emojis_count", module: "Guild", description: "Number of emojis", example: "{guild.emojis.cache.size}" },
  { name: "guild_boost_count", module: "Guild", description: "Number of boosts", example: "{guild.premiumSubscriptionCount}" },
  { name: "guild_boost_level", module: "Guild", description: "Boost level", example: "{guild.premiumTier}" },
  { name: "guild_channels_count", module: "Guild", description: "Number of channels", example: "{guild.channels.cache.size}" },
  { name: "guild_text_channels_count", module: "Guild", description: "Text channels", example: "{guild.channels.cache.filter(c => c.isTextBased()).size}" },
  { name: "guild_voice_channels_count", module: "Guild", description: "Voice channels", example: "{guild.channels.cache.filter(c => c.isVoiceBased()).size}" },
  { name: "guild_createdAt", module: "Guild", description: "Guild creation date", example: "{guild.createdAt}" },
  { name: "guild_banner", module: "Guild", description: "Guild banner URL", example: "{guild.bannerURL()}" },
  { name: "guild_description", module: "Guild", description: "Guild description", example: "{guild.description}" },
  { name: "guild_vanityURL", module: "Guild", description: "Guild vanity URL", example: "{guild.vanityURLCode}" },
  { name: "guild_icon_hash", module: "Guild", description: "Guild icon hash", example: "{guild.icon}" },
  { name: "guild_max_members", module: "Guild", description: "Maximum members allowed", example: "{guild.maxMembers}" },
  { name: "guild_default_notifications", module: "Guild", description: "Default notification level", example: "{guild.defaultMessageNotifications}" },
  { name: "guild_features", module: "Guild", description: "Guild features array", example: "{guild.features}" },

  // ==========================
  // Bot module (22)
  // ==========================
  { name: "bot_id", module: "Bot", description: "Bot user ID", example: "{client.user.id}" },
  { name: "bot_tag", module: "Bot", description: "Bot tag", example: "{client.user.tag}" },
  { name: "bot_name", module: "Bot", description: "Bot username", example: "{client.user.username}" },
  { name: "bot_avatar", module: "Bot", description: "Bot avatar URL", example: "{client.user.avatarURL()}" },
  { name: "bot_guilds_count", module: "Bot", description: "Number of guilds bot is in", example: "{client.guilds.cache.size}" },
  { name: "bot_latency", module: "Bot", description: "Ping latency", example: "{client.ws.ping}" },
  { name: "bot_commands_count", module: "Bot", description: "Total commands loaded", example: "{client.slashCommands.size}" },
  { name: "bot_prefixes_count", module: "Bot", description: "Total prefix commands", example: "{client.prefixCommands.size}" },
  { name: "bot_readyAt", module: "Bot", description: "Bot ready timestamp", example: "{client.readyAt}" },
  { name: "bot_uptime", module: "Bot", description: "Bot uptime ms", example: "{client.uptime}" },
  { name: "bot_status", module: "Bot", description: "Presence status", example: "{client.user.presence.status}" },
  { name: "bot_activity", module: "Bot", description: "Current activity", example: "{client.user.presence.activities[0].name}" },
  { name: "bot_total_users", module: "Bot", description: "Total users seen", example: "{client.users.cache.size}" },
  { name: "bot_total_channels", module: "Bot", description: "Total channels seen", example: "{client.channels.cache.size}" },
  { name: "bot_api_version", module: "Bot", description: "Discord API version", example: "v10" },
  { name: "bot_owner_id", module: "Bot", description: "Owner user ID", example: "{process.env.OWNER_ID}" },
  { name: "bot_branch", module: "Bot", description: "Git branch", example: "{process.env.BRANCH}" },
  { name: "bot_build", module: "Bot", description: "Bot build version", example: "{process.env.BUILD}" },
  { name: "bot_commands_loaded", module: "Bot", description: "List of loaded commands", example: "{[...client.slashCommands.keys()]}" },
  { name: "bot_prefixes_loaded", module: "Bot", description: "List of prefix commands", example: "{[...client.prefixCommands.keys()]}" },

  // ==========================
  // System module (22)
  // ==========================
  { name: "system_node_version", module: "System", description: "Node.js version", example: "{process.version}" },
  { name: "system_platform", module: "System", description: "OS platform", example: "{process.platform}" },
  { name: "system_memory_total", module: "System", description: "Total memory", example: "{process.memoryUsage().heapTotal}" },
  { name: "system_memory_used", module: "System", description: "Used memory", example: "{process.memoryUsage().heapUsed}" },
  { name: "system_uptime", module: "System", description: "Process uptime (s)", example: "{process.uptime()}" },
  { name: "system_cpu_count", module: "System", description: "CPU cores", example: "{require('os').cpus().length}" },
  { name: "system_arch", module: "System", description: "CPU architecture", example: "{process.arch}" },
  { name: "system_temp_dir", module: "System", description: "Temporary directory", example: "{require('os').tmpdir()}" },
  { name: "system_hostname", module: "System", description: "Hostname", example: "{require('os').hostname()}" },
  { name: "system_network_interfaces", module: "System", description: "Network interfaces", example: "{require('os').networkInterfaces()}" },
  { name: "system_env_vars", module: "System", description: "Environment variables", example: "{process.env}" },
  { name: "system_pid", module: "System", description: "Process ID", example: "{process.pid}" },
  { name: "system_cwd", module: "System", description: "Current working directory", example: "{process.cwd()}" },
  { name: "system_version", module: "System", description: "Bot version", example: "{process.env.BOT_VERSION}" },
  { name: "system_node_exec_path", module: "System", description: "Node exec path", example: "{process.execPath}" },
  { name: "system_env_mode", module: "System", description: "Environment mode", example: "{process.env.NODE_ENV}" },
  { name: "system_timezone", module: "System", description: "System timezone", example: "{Intl.DateTimeFormat().resolvedOptions().timeZone}" },
  { name: "system_locale", module: "System", description: "System locale", example: "{Intl.DateTimeFormat().resolvedOptions().locale}" },
  { name: "system_pid_path", module: "System", description: "PID file path", example: "{process.env.PID_PATH}" },
  { name: "system_log_path", module: "System", description: "Log file path", example: "{process.env.LOG_PATH}" },
  { name: "system_temp_files", module: "System", description: "Temp files count", example: "{require('fs').readdirSync(require('os').tmpdir()).length}" },
  { name: "system_threads", module: "System", description: "Active threads", example: "{require('worker_threads').threadId}" },
];

export const resolveVariable = (name) => {
  const v = variables.find((v) => v.name === name);
  return v ? v.example : undefined;
};
