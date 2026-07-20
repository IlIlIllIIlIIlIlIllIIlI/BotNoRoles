import { type Message, EmbedBuilder } from "discord.js";
import { removeAdmin } from "../admins-db.js";
import { isOwner } from "../owner.js";

export async function handleKaddremoveadmin(message: Message): Promise<void> {
  if (!message.guild || !message.member) return;

  if (!isOwner(message.author.id)) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ This command is for the owner only."),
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
          .setDescription("❌ You must mention a user. Example: `kaddremoveadmin @user`"),
      ],
    });
    return;
  }

  const removed = await removeAdmin(message.guild.id, target.id);
  if (!removed) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`❌ <@${target.id}> is not in the admin list.`),
      ],
    });
    return;
  }

  await message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle("🗑️ Admin Removed")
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
