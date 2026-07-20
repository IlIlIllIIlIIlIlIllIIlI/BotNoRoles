import { type Message, EmbedBuilder } from "discord.js";
import { hasAdminPermission, hasNorolePermission } from "../permissions.js";
import { isOwner } from "../owner.js";

export async function handleKhelp(message: Message): Promise<void> {
  if (!message.guild || !message.member) return;

  const owner = isOwner(message.author.id);
  const isAdmin = !owner && (await hasAdminPermission(message.member));
  const isMod = !owner && !isAdmin && (await hasNorolePermission(message.member));

  const embed = new EmbedBuilder().setColor(0x5865f2).setTitle("📖 Bot Commands").setTimestamp();

  // Everyone who has any access sees norole commands
  if (owner || isAdmin || isMod) {
    embed.addFields({
      name: "⚔️ Norole Commands",
      value: [
        "`kaddnoroles @user` — Remove all roles from a user for 1, 2, or 3 days",
        "`removenoroles @user` — Restore a user's roles early",
        "`kcheck @user` — Show active norole info for a user",
      ].join("\n"),
      inline: false,
    });
  }

  // Admin + Owner see mod management
  if (owner || isAdmin) {
    embed.addFields({
      name: "🛡️ Mod Management",
      value: [
        "`kaddmod @user` — Add a mod (can use norole commands)",
        "`kaddremovemod @user` — Remove a mod",
      ].join("\n"),
      inline: false,
    });
  }

  // Owner only sees admin management
  if (owner) {
    embed.addFields({
      name: "👑 Admin Management (Owner only)",
      value: [
        "`kaddadmin @user` — Add an admin (can manage mods)",
        "`kaddremoveadmin @user` — Remove an admin",
      ].join("\n"),
      inline: false,
    });
  }

  // Everyone can see kaddlist and khelp
  embed.addFields({
    name: "📋 General",
    value: ["`kaddlist` — Show all admins and mods", "`khelp` — Show this help message"].join(
      "\n",
    ),
    inline: false,
  });

  await message.reply({ embeds: [embed] });
}
