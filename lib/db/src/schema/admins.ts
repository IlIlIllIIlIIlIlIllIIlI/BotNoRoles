import { pgTable, text, timestamp, serial } from "drizzle-orm/pg-core";

export const botAdminsTable = pgTable("bot_admins", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  addedBy: text("added_by").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BotAdmin = typeof botAdminsTable.$inferSelect;
export type InsertBotAdmin = typeof botAdminsTable.$inferInsert;
