import { db, norolesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import type { InsertNoRole, NoRole } from "@workspace/db";

export async function addNorole(data: InsertNoRole): Promise<NoRole> {
  const [row] = await db.insert(norolesTable).values(data).returning();
  if (!row) throw new Error("Failed to insert norole");
  return row;
}

export async function getNorole(
  guildId: string,
  userId: string,
): Promise<NoRole | undefined> {
  const [row] = await db
    .select()
    .from(norolesTable)
    .where(and(eq(norolesTable.guildId, guildId), eq(norolesTable.userId, userId)));
  return row;
}

export async function getAllNoroles(): Promise<NoRole[]> {
  return db.select().from(norolesTable);
}

export async function removeNorole(id: number): Promise<void> {
  await db.delete(norolesTable).where(eq(norolesTable.id, id));
}

export async function removeNoroleByUser(
  guildId: string,
  userId: string,
): Promise<NoRole | undefined> {
  const [row] = await db
    .delete(norolesTable)
    .where(and(eq(norolesTable.guildId, guildId), eq(norolesTable.userId, userId)))
    .returning();
  return row;
}
