import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const rsvps = pgTable('rsvps', {
  id: uuid().primaryKey(),
  name: text().notNull(),
  email: text().notNull(),
  attendance: text().notNull(),
  guests: integer().notNull(),
  events: text().array().notNull(),
  note: text().notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
