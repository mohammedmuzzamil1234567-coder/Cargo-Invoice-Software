import { sql } from "drizzle-orm";
import {
  date,
  check,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const invoicesTable = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: text("owner_id").notNull(),
    invoiceNumber: text("invoice_number").notNull(),
    invoiceDate: date("invoice_date").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    customerVatNumber: text("customer_vat_number"),
    subtotal: numeric("subtotal", { precision: 14, scale: 2 }).notNull(),
    vat: numeric("vat", { precision: 14, scale: 2 }).notNull(),
    grandTotal: numeric("grand_total", {
      precision: 14,
      scale: 2,
    }).notNull(),
    paymentStatus: text("payment_status").notNull().default("UNPAID"),
    invoiceJson: jsonb("invoice_json").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    ownerInvoiceNumberUnique: unique("invoices_owner_invoice_number_unique").on(
      table.ownerId,
      table.invoiceNumber,
    ),
    paymentStatusCheck: check(
      "invoices_payment_status_check",
      sql`${table.paymentStatus} in ('PAID', 'UNPAID')`,
    ),
    ownerIndex: index("invoices_owner_id_idx").on(table.ownerId),
    ownerDateIndex: index("invoices_owner_date_idx").on(
      table.ownerId,
      table.invoiceDate,
    ),
  }),
);

export const insertInvoiceSchema = createInsertSchema(invoicesTable)
  .omit({ id: true, createdAt: true, updatedAt: true })
  .extend({
    paymentStatus: z.enum(["PAID", "UNPAID"]).default("UNPAID"),
  });

export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InvoiceRecord = typeof invoicesTable.$inferSelect;