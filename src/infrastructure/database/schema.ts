import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import type { Workspace } from "./store";
export const workspaces = pgTable("workspaces", {
  id: text("id").primaryKey(),
  data: jsonb("data").$type<Workspace>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
