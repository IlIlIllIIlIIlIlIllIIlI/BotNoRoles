import { type Message, EmbedBuilder } from "discord.js";
import { addMod, getModExists } from "../mods-db.js";
import { hasAdminPermission } from "../permissions.js";

export async function handleKaddmod(message: Message): Promise<void> {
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
          .setDescription("❌ You must mention a user. Example: `kaddmod @user`"),
      ],
    });
    return;
  }

  if (target.user.bot) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe74c3c)
          .setDescription("❌ You cannot add a bot as a mod."),
      ],
    });
    return;
  }

  const existing = await getModExists(message.guild.id, target.id);
  if (existing) {
    await message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xe67e22)
          .setDescription(`⚠️ <@${target.id}> is already in the mod list.`),
      ],
    });
    return;
  }

  await addMod({
    guildId: message.guild.id,
    userId: target.id,
    addedBy: message.author.id,
  });

  await message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(0x00b894)
        .setTitle("✅ Mod Added")
        .setThumbnail(target.user.displayAvatarURL())
        .addFields(
          { name: "👤 Member", value: `<@${target.id}>`, inline: true },
          { name: "👮 Added by", value: `<@${message.author.id}>`, inline: true },
        )
        .setDescription("They can now use norole commands.")
        .setTimestamp(),
    ],
  });
}
