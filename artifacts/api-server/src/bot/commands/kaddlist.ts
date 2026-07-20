import { type Message, EmbedBuilder } from "discord.js";
import { getAllAdmins } from "../admins-db.js";
import { getAllMods } from "../mods-db.js";

export async function handleKaddlist(message: Message): Promise<void> {
  if (!message.guild) return;

  const [admins, mods] = await Promise.all([
    getAllAdmins(message.guild.id),
    getAllMods(message.guild.id),
  ]);

  const adminLines =
    admins.length > 0
      ? admins.map(
          (a, i) =>
            `**${i + 1}.** <@${a.userId}> — Added by <@${a.addedBy}> on <t:${Math.floor(new Date(a.addedAt).getTime() / 1000)}:d>`,
        )
      : ["No admins added yet."];

  const modLines =
    mods.length > 0
      ? mods.map(
          (m, i) =>
            `**${i + 1}.** <@${m.userId}> — Added by <@${m.addedBy}> on <t:${Math.floor(new Date(m.addedAt).getTime() / 1000)}:d>`,
        )
      : ["No mods added yet."];

  const embed = new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle("📋 Staff List")
    .addFields(
      {
        name: `🛡️ Admins (${admins.length})`,
        value: adminLines.join("\n").slice(0, 1024),
        inline: false,
      },
      {
        name: `⚔️ Mods (${mods.length})`,
        value: modLines.join("\n").slice(0, 1024),
        inline: false,
      },
    )
    .setTimestamp();

  await message.reply({ embeds: [embed] });
}
