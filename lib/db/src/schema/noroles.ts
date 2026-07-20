import { pgTable, text, timestamp, serial, jsonb } from "drizzle-orm/pg-core";

export const norolesTable = pgTable("noroles", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  userId: text("user_id").notNull(),
  moderatorId: text("moderator_id").notNull(),
  noroleId: text("norole_id").notNull(),
  originalRoles: jsonb("original_roles").$type<string[]>().notNull().default([]),
  givenAt: timestamp("given_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export type NoRole = typeof norolesTable.$inferSelect;
export type InsertNoRole = typeof norolesTable.$inferInsert;
