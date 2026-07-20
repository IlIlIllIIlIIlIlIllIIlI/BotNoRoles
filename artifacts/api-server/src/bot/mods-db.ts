import { db, botModsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import type { InsertBotMod, BotMod } from "@workspace/db";

export async function addMod(data: InsertBotMod): Promise<BotMod> {
  const [row] = await db.insert(botModsTable).values(data).returning();
  if (!row) throw new Error("Failed to insert mod");
  return row;
}

export async function removeMod(
  guildId: string,
  userId: string,
): Promise<BotMod | undefined> {
  const [row] = await db
    .delete(botModsTable)
    .where(and(eq(botModsTable.guildId, guildId), eq(botModsTable.userId, userId)))
    .returning();
  return row;
}

export async function isMod(guildId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select()
    .from(botModsTable)
    .where(and(eq(botModsTable.guildId, guildId), eq(botModsTable.userId, userId)));
  return !!row;
}

export async function getModExists(
  guildId: string,
  userId: string,
): Promise<BotMod | undefined> {
  const [row] = await db
    .select()
    .from(botModsTable)
    .where(and(eq(botModsTable.guildId, guildId), eq(botModsTable.userId, userId)));
  return row;
}

export async function getAllMods(guildId: string): Promise<BotMod[]> {
  return db
    .select()
    .from(botModsTable)
    .where(eq(botModsTable.guildId, guildId));
}
