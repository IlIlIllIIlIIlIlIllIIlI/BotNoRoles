import { type Client, type Message, EmbedBuilder } from "discord.js";
import { getNorole } from "../db.js";

export async function handleKcheck(
  client: Client,
  message: Message,
): Promise<void> {
  if (!message.guild) return;

  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You must mention a user. Example: `kcheck @user`"),
      ],
    });
    return;
  }

  const entry = await getNorole(message.guild.id, target.id);
  if (!entry) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x95a5a6)
          .setDescription(`ℹ️ <@${target.id}> does not have an active norole.`),
      ],
    });
    return;
  }

  const givenAt = new Date(entry.givenAt);
  const expiresAt = new Date(entry.expiresAt);
  const now = Date.now();
  const remaining = expiresAt.getTime() - now;

  const remainingText = formatDuration(remaining);

  let color = 0xe74c3c;
  if (remaining > 48 * 60 * 60 * 1000) color = 0x3498db;
  else if (remaining > 24 * 60 * 60 * 1000) color = 0xe67e22;

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle("🔍 Norole Information")
    .setThumbnail(target.user.displayAvatarURL())
    .addFields(
      { name: "👤 Member", value: `<@${target.id}>`, inline: true },
      { name: "👮 Norole Given by", value: `<@${entry.moderatorId}>`, inline: true },
      { name: "\u200b", value: "\u200b", inline: true },
      {
        name: "📅 Given At",
        value: `<t:${Math.floor(givenAt.getTime() / 1000)}:F>`,
        inline: false,
      },
      {
        name: "⏰ Expires",
        value: `<t:${Math.floor(expiresAt.getTime() / 1000)}:F>\n( <t:${Math.floor(expiresAt.getTime() / 1000)}:R> )`,
        inline: false,
      },
      {
        name: "⌛ Time Remaining",
        value: remainingText,
        inline: true,
      },
      {
        name: "📦 Saved Roles",
        value: `${entry.originalRoles.length} role(s)`,
        inline: true,
      },
    )
    .setFooter({ text: `User ID: ${target.id}` })
    .setTimestamp();

  await message.reply({ embeds: [embed] });
}

function formatDuration(ms: number): string {
  if (ms <= 0) return "Expired ⚠️";

  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.length > 0 ? parts.join(" ") : "Less than a minute";
}
