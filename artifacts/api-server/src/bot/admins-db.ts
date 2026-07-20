import { db, botAdminsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import type { InsertBotAdmin, BotAdmin } from "@workspace/db";

export async function addAdmin(data: InsertBotAdmin): Promise<BotAdmin> {
  const [row] = await db.insert(botAdminsTable).values(data).returning();
  if (!row) throw new Error("Failed to insert admin");
  return row;
}

export async function removeAdmin(
  guildId: string,
  userId: string,
): Promise<BotAdmin | undefined> {
  const [row] = await db
    .delete(botAdminsTable)
    .where(and(eq(botAdminsTable.guildId, guildId), eq(botAdminsTable.userId, userId)))
    .returning();
  return row;
}

export async function isAdmin(guildId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select()
    .from(botAdminsTable)
    .where(and(eq(botAdminsTable.guildId, guildId), eq(botAdminsTable.userId, userId)));
  return !!row;
}

export async function getAdminExists(
  guildId: string,
  userId: string,
): Promise<BotAdmin | undefined> {
  const [row] = await db
    .select()
    .from(botAdminsTable)
    .where(and(eq(botAdminsTable.guildId, guildId), eq(botAdminsTable.userId, userId)));
  return row;
}

export async function getAllAdmins(guildId: string): Promise<BotAdmin[]> {
  return db
    .select()
    .from(botAdminsTable)
    .where(eq(botAdminsTable.guildId, guildId));
}
