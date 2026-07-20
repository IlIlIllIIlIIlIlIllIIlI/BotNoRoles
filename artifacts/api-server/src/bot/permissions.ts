import type { GuildMember } from "discord.js";
import { isAdmin } from "./admins-db.js";
import { isMod } from "./mods-db.js";
import { isOwner } from "./owner.js";

/**
 * Owner or Admin — can run kaddmod / kaddremovemod
 */
export async function hasAdminPermission(member: GuildMember): Promise<boolean> {
  if (isOwner(member.id)) return true;
  return isAdmin(member.guild.id, member.id);
}

/**
 * Owner, Admin, or Mod — can run noroles commands
 */
export async function hasNorolePermission(member: GuildMember): Promise<boolean> {
  if (isOwner(member.id)) return true;
  if (await isAdmin(member.guild.id, member.id)) return true;
  return isMod(member.guild.id, member.id);
}
