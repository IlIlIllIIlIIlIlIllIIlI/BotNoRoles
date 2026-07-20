import {
  type Client,
  type Message,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  type GuildMember,
} from "discord.js";
import { logger } from "../../lib/logger.js";
import { BOT_CONFIG, type DurationType } from "../config.js";
import { addNorole, getNorole } from "../db.js";
import { scheduleExpiry } from "../scheduler.js";

export async function handleKaddnoroles(
  client: Client,
  message: Message,
): Promise<void> {
  if (!message.guild || !message.member) return;

  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You must mention a user. Example: `kaddnoroles @user`"),
      ],
    });
    return;
  }

  if (target.user.bot) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You cannot apply noroles to a bot."),
      ],
    });
    return;
  }

  const existing = await getNorole(message.guild.id, target.id);
  if (existing) {
    const expiresAt = new Date(existing.expiresAt);
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setTitle("⚠️ Norole Already Active")
          .setDescription(
            `<@${target.id}> already has an active norole.\n` +
              `Expires: <t:${Math.floor(expiresAt.getTime() / 1000)}:F>\n` +
              `( <t:${Math.floor(expiresAt.getTime() / 1000)}:R> )`,
          ),
      ],
    });
    return;
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`noroles:1d:${target.id}`)
      .setLabel("1 Day")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`noroles:2d:${target.id}`)
      .setLabel("2 Days")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`noroles:3d:${target.id}`)
      .setLabel("3 Days")
      .setStyle(ButtonStyle.Secondary),
  );

  const embed = new EmbedBuilder()
    .setColor(0xe74c3c)
    .setTitle("🔇 Select Norole Duration")
    .setDescription(`Choose how long to norole <@${target.id}>`)
    .setThumbnail(target.user.displayAvatarURL())
    .setFooter({ text: "This message expires in 60 seconds" })
    .setTimestamp();

  const reply = await message.reply({ embeds: [embed], components: [row] });

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 60_000,
    filter: (i) => i.user.id === message.author.id,
  });

  collector.on("collect", async (interaction) => {
    collector.stop("selected");

    const parts = interaction.customId.split(":");
    const duration = parts[1] as DurationType;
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

    await interaction.deferUpdate();

    try {
      const originalRoles = target.roles.cache
        .filter(
          (r) =>
            r.id !== message.guild!.id &&
            !r.managed &&
            !Object.values(BOT_CONFIG.noroleIds).includes(r.id),
        )
        .map((r) => r.id);

      const rolesToRemove = target.roles.cache.filter(
        (r) => r.id !== message.guild!.id && !r.managed,
      );
      for (const [, role] of rolesToRemove) {
        await (target as GuildMember).roles.remove(role).catch(() => null);
      }

      await (target as GuildMember).roles.add(noroleId).catch((err: unknown) => {
        logger.error({ err }, "Failed to add norole");
        throw new Error("Failed to add role. Make sure the bot has Manage Roles permission.");
      });

      const expiresAt = new Date(Date.now() + BOT_CONFIG.durations[duration]);
      const entry = await addNorole({
        guildId: message.guild!.id,
        userId: target.id,
        moderatorId: message.author.id,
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
          { name: "👮 Moderator", value: `<@${message.author.id}>`, inline: true },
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

      await reply.edit({ embeds: [confirmEmbed], components: [] });

      logger.info(
        { userId: target.id, modId: message.author.id, duration },
        "Norole applied",
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred";
      await reply.edit({
        embeds: [
          new EmbedBuilder()
            .setColor(0xe74c3c)
            .setTitle("❌ Failed to Apply Norole")
            .setDescription(msg),
        ],
        components: [],
      });
    }
  });

  collector.on("end", async (_, reason) => {
    if (reason !== "selected") {
      const expired = new EmbedBuilder()
        .setColor(0x95a5a6)
        .setTitle("⏰ Selection Timed Out")
        .setDescription("No duration was selected in time.");
      await reply.edit({ embeds: [expired], components: [] }).catch(() => null);
    }
  });
}
