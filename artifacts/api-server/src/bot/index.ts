import {
  Client,
  GatewayIntentBits,
  type Message,
  type Interaction,
  EmbedBuilder,
  type GuildMember,
  ComponentType,
} from "discord.js";
import { logger } from "../lib/logger.js";
import { handleKaddnoroles } from "./commands/kaddnoroles.js";
import { handleRemovenoroles } from "./commands/removenoroles.js";
import { handleKcheck } from "./commands/kcheck.js";
import { handleKaddadmin } from "./commands/kaddadmin.js";
import { handleKaddremoveadmin } from "./commands/kaddremoveadmin.js";
import { handleKaddmod } from "./commands/kaddmod.js";
import { handleKaddremovemod } from "./commands/kaddremovemod.js";
import { handleKaddlist } from "./commands/kaddlist.js";
import { handleKhelp } from "./commands/khelp.js";
import { scheduleAllExpirations, scheduleExpiry, cancelExpiry } from "./scheduler.js";
import { addNorole, getNorole, removeNoroleByUser } from "./db.js";
import { BOT_CONFIG, type DurationType } from "./config.js";
import { hasNorolePermission } from "./permissions.js";

export function startBot(): void {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) {
    logger.warn("DISCORD_BOT_TOKEN is not set — Discord bot will not start");
    return;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.on("ready", async () => {
    logger.info({ tag: client.user?.tag }, "Discord bot is ready");
    await scheduleAllExpirations(client);
  });

  client.on("messageCreate", (message: Message) => {
    void handleMessage(client, message);
  });

  // Handle button interactions for noroles added via kaddnoroles (fallback for cross-restart buttons)
  client.on("interactionCreate", (interaction: Interaction) => {
    handleInteraction(client, interaction).catch((err: unknown) => {
      logger.error({ err }, "Unhandled interaction error");
    });
  });

  client.login(token).catch((err: unknown) => {
    logger.error({ err }, "Failed to login to Discord");
  });
}

async function handleMessage(client: Client, message: Message): Promise<void> {
  if (message.author.bot || !message.guild || !message.member) return;

  const content = message.content.trim();
  const member = message.member as GuildMember;

  // Admin management commands — only server owner / Administrator
  if (content.startsWith("kaddadmin")) {
    await handleKaddadmin(message);
    return;
  }
  if (content.startsWith("kaddremoveadmin")) {
    await handleKaddremoveadmin(message);
    return;
  }
  if (content.startsWith("kaddremovemod")) {
    await handleKaddremovemod(message);
    return;
  }
  if (content.startsWith("kaddmod")) {
    await handleKaddmod(message);
    return;
  }
  if (content.startsWith("kaddlist")) {
    await handleKaddlist(message);
    return;
  }
  if (content.startsWith("khelp")) {
    await handleKhelp(message);
    return;
  }

  // Noroles commands — require permission
  const noroleCommands = ["kaddnoroles", "removenoroles", "kcheck"];
  const isNoroleCmd = noroleCommands.some((cmd) => content.startsWith(cmd));
  if (!isNoroleCmd) return;

  const allowed = await hasNorolePermission(member);
  if (!allowed) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You do not have permission to use this command."),
      ],
    });
    return;
  }

  if (content.startsWith("kaddnoroles")) {
    await handleKaddnoroles(client, message);
  } else if (content.startsWith("removenoroles")) {
    await handleRemovenoroles(client, message);
  } else if (content.startsWith("kcheck")) {
    await handleKcheck(client, message);
  }
}

async function handleInteraction(client: Client, interaction: Interaction): Promise<void> {
  if (!interaction.isButton()) return;

  const { customId } = interaction;
  if (!customId.startsWith("noroles:")) return;

  const parts = customId.split(":");
  if (parts.length < 3) return;

  const duration = parts[1] as DurationType;
  const userId = parts[2];

  if (!interaction.guild) return;

  // Only the moderator who triggered the command can click (enforced in collector filter)
  // But for global interactions (after restart), allow any admin
  const clicker = interaction.member as GuildMember;
  const hasPermission =
    clicker.permissions.has("ManageRoles") ||
    clicker.permissions.has("Administrator");

  if (!hasPermission) {
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You do not have permission to use this button."),
      ],
      ephemeral: true,
    });
    return;
  }

  const noroleId = BOT_CONFIG.noroleIds[duration];
  if (!noroleId) {
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ Role configuration error. Contact an administrator."),
      ],
      ephemeral: true,
    });
    return;
  }

  const existing = await getNorole(interaction.guild.id, userId);
  if (existing) {
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`⚠️ <@${userId}> already has an active norole.`),
      ],
      ephemeral: true,
    });
    return;
  }

  try {
    await interaction.deferUpdate();
  } catch {
    return; // Interaction expired (e.g. bot restarted), ignore it
  }

  const target = await interaction.guild.members.fetch(userId).catch(() => null);
  if (!target) {
    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ Could not find the member in this server."),
      ],
      components: [],
    });
    return;
  }

  const originalRoles = target.roles.cache
    .filter(
      (r) =>
        r.id !== interaction.guild!.id &&
        !r.managed &&
        !Object.values(BOT_CONFIG.noroleIds).includes(r.id),
    )
    .map((r) => r.id);

  const rolesToRemove = target.roles.cache.filter(
    (r) => r.id !== interaction.guild!.id && !r.managed,
  );
  for (const [, role] of rolesToRemove) {
    await target.roles.remove(role).catch(() => null);
  }

  await target.roles.add(noroleId).catch(() => null);

  const expiresAt = new Date(Date.now() + BOT_CONFIG.durations[duration]);
  const entry = await addNorole({
    guildId: interaction.guild.id,
    userId: target.id,
    moderatorId: interaction.user.id,
    noroleId,
    originalRoles,
    expiresAt,
  });

  scheduleExpiry(client, entry);

  const confirmEmbed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setTitle("✅ Norole Applied")
    .setThumbnail(target.user.displayAvatarURL())
    .addFields(
      { name: "👤 Member", value: `<@${target.id}>`, inline: true },
      { name: "👮 Moderator", value: `<@${interaction.user.id}>`, inline: true },
      { name: "⏱️ Duration", value: BOT_CONFIG.labels[duration], inline: true },
      {
        name: "📅 Expires",
        value: `<t:${Math.floor(expiresAt.getTime() / 1000)}:F>\n( <t:${Math.floor(expiresAt.getTime() / 1000)}:R> )`,
        inline: false,
      },
      {
        name: "📦 Saved Roles",
        value: originalRoles.length > 0 ? `${originalRoles.length} role(s)` : "None",
        inline: true,
      },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [confirmEmbed], components: [] });
}
