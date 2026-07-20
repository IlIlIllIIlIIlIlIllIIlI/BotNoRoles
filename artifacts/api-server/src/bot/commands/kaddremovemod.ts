import { type Message, EmbedBuilder } from "discord.js";
import { removeMod } from "../mods-db.js";
import { hasAdminPermission } from "../permissions.js";

export async function handleKaddremovemod(message: Message): Promise<void> {
  if (!message.guild || !message.member) return;

  const allowed = await hasAdminPermission(message.member);
  if (!allowed) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ This command is for admins only."),
      ],
    });
    return;
  }

  const target = message.mentions.members?.first();
  if (!target) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You must mention a user. Example: `kaddremovemod @user`"),
      ],
    });
    return;
  }

  const removed = await removeMod(message.guild.id, target.id);
  if (!removed) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`❌ <@${target.id}> is not in the mod list.`),
      ],
    });
    return;
  }

  await message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle("🗑️ Mod Removed")
        .setThumbnail(target.user.displayAvatarURL())
        .addFields(
          { name: "👤 Member", value: `<@${target.id}>`, inline: true },
          { name: "👮 Removed by", value: `<@${message.author.id}>`, inline: true },
        )
        .setDescription("They can no longer use norole commands.")
        .setTimestamp(),
    ],
  });
}
