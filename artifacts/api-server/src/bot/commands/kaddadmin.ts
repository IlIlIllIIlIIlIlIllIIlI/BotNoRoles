import { type Message, EmbedBuilder } from "discord.js";
import { addAdmin, getAdminExists } from "../admins-db.js";
import { isOwner } from "../owner.js";

export async function handleKaddadmin(message: Message): Promise<void> {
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
          .setDescription("❌ You must mention a user. Example: `kaddadmin @user`"),
      ],
    });
    return;
  }

  if (target.user.bot) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You cannot add a bot as an admin."),
      ],
    });
    return;
  }

  const existing = await getAdminExists(message.guild.id, target.id);
  if (existing) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`⚠️ <@${target.id}> is already in the admin list.`),
      ],
    });
    return;
  }

  await addAdmin({
    guildId: message.guild.id,
    userId: target.id,
    addedBy: message.author.id,
  });

  await message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0x00b894)
        .setTitle("✅ Admin Added")
        .setThumbnail(target.user.displayAvatarURL())
        .addFields(
          { name: "👤 Member", value: `<@${target.id}>`, inline: true },
          { name: "👮 Added by", value: `<@${message.author.id}>`, inline: true },
        )
        .setDescription("They can now use `kaddmod` / `kaddremovemod` to manage mods.")
        .setTimestamp(),
    ],
  });
}
