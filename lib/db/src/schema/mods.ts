import { pgTable, text, timestamp, serial } from "drizzle-orm/pg-core";

export const botModsTable = pgTable("bot_mods", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  addedBy: text("added_by").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BotMod = typeof botModsTable.$inferSelect;
export type InsertBotMod = typeof botModsTable.$inferInsert;
