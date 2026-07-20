import { type Client, type Message, EmbedBuilder, type GuildMember } from "discord.js";
import { logger } from "../../lib/logger.js";
import { removeNoroleByUser } from "../db.js";
import { cancelExpiry } from "../scheduler.js";

export async function handleRemovenoroles(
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
          .setDescription("❌ You must mention a user. Example: `removenoroles @user`"),
      ],
    });
    return;
  }

  const entry = await removeNoroleByUser(message.guild.id, target.id);
  if (!entry) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`❌ <@${target.id}> does not have an active norole.`),
      ],
    });
    return;
  }

  cancelExpiry(entry.id);

  const restoredRoles: string[] = [];
  const failedRoles: string[] = [];

  try {
    await (target as GuildMember).roles.remove(entry.noroleId).catch(() => null);

    for (const roleId of entry.originalRoles) {
      const role = message.guild.roles.cache.get(roleId);
      if (role && !role.managed) {
        try {
          await (target as GuildMember).roles.add(roleId);
          restoredRoles.push(roleId);
        } catch {
          failedRoles.push(roleId);
        }
      }
    }

    const embed = new EmbedBuilder()
      .setColor(0x00b894)
      .setTitle("✅ Norole Removed")
      .setThumbnail(target.user.displayAvatarURL())
      .addFields(
        { name: "👤 Member", value: `<@${target.id}>`, inline: true },
        { name: "👮 Removed by", value: `<@${message.author.id}>`, inline: true },
        {
          name: "📦 Roles Restored",
          value: restoredRoles.length > 0 ? `${restoredRoles.length} role(s)` : "None",
          inline: true,
        },
      )
      .setTimestamp();

    if (failedRoles.length > 0) {
      embed.addFields({
        name: "⚠️ Failed to Restore",
        value: `${failedRoles.length} role(s) (may have been deleted)`,
        inline: false,
      });
    }

    await message.reply({ embeds: [embed] });

    logger.info(
      { userId: target.id, modId: message.author.id, restoredCount: restoredRoles.length },
      "Norole removed manually",
    );
  } catch (err) {
    logger.error({ err }, "Error removing norole");
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setTitle("❌ Error")
          .setDescription("Failed to remove norole. Make sure the bot has Manage Roles permission."),
      ],
    });
  }
}
