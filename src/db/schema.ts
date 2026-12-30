import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    checkedUrl: text("checked_url").notNull(),
    overallScore: integer("overall_score").notNull(),
    scoresJson: text("scores_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("leads_created_at_idx").on(table.createdAt),
    index("leads_email_url_idx").on(table.email, table.checkedUrl),
  ]
);

export type LeadRow = typeof leads.$inferSelect;
export type NewLeadRow = typeof leads.$inferInsert;
