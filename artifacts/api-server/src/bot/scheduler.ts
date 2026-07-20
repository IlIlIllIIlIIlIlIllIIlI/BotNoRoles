import type { Client } from "discord.js";
import { logger } from "../lib/logger.js";
import { getAllNoroles, removeNorole } from "./db.js";
import type { NoRole } from "@workspace/db";

const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function scheduleExpiry(client: Client, entry: NoRole): void {
  const existing = timers.get(entry.id);
  if (existing) clearTimeout(existing);

  const now = Date.now();
  const expiresAt = new Date(entry.expiresAt).getTime();
  const delay = Math.max(0, expiresAt - now);

  const timer = setTimeout(() => {
    void expireNorole(client, entry);
  }, delay);

  timers.set(entry.id, timer);
}

export function cancelExpiry(id: number): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

async function expireNorole(client: Client, entry: NoRole): Promise<void> {
  timers.delete(entry.id);

  try {
    const guild = await client.guilds.fetch(entry.guildId).catch(() => null);
    if (!guild) return;

    const member = await guild.members.fetch(entry.userId).catch(() => null);
    if (!member) {
      await removeNorole(entry.id);
      return;
    }

    await member.roles.remove(entry.noroleId).catch(() => null);

    for (const roleId of entry.originalRoles) {
      const role = guild.roles.cache.get(roleId);
      if (role && !role.managed) {
        await member.roles.add(roleId).catch(() => null);
      }
    }

    await removeNorole(entry.id);

    const channel = guild.systemChannel;
    if (channel) {
      const { EmbedBuilder } = await import("discord.js");
      const embed = new EmbedBuilder()
        .setColor(0x00b894)
        .setTitle("✅ Norole Expired")
        .setDescription(`<@${entry.userId}>'s norole has expired and their roles have been restored.`)
        .setTimestamp();
      await channel.send({ embeds: [embed] }).catch(() => null);
    }

    logger.info({ userId: entry.userId, guildId: entry.guildId }, "Norole expired, roles restored");
  } catch (err) {
    logger.error({ err, entryId: entry.id }, "Error expiring norole");
  }
}

export async function scheduleAllExpirations(client: Client): Promise<void> {
  try {
    const entries = await getAllNoroles();
    logger.info({ count: entries.length }, "Scheduling norole expirations");
    for (const entry of entries) {
      scheduleExpiry(client, entry);
    }
  } catch (err) {
    logger.error({ err }, "Failed to schedule norole expirations");
  }
}
