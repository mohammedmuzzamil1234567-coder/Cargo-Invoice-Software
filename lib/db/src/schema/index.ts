// Export your models here. Add one export per file
// export * from "./posts";
//
// Each model/table should ideally be split into different files.
// Each model/table should define a Drizzle table, insert schema, and types:
//
//   import { pgTable, text, serial } from "drizzle-orm/pg-core";
//   import { createInsertSchema } from "drizzle-zod";
//   import { z } from "zod/v4";
//
//   export const postsTable = pgTable("posts", {
//     id: serial("id").primaryKey(),
//     title: text("title").notNull(),
//   });
//
//   export const insertPostSchema = createInsertSchema(postsTable).omit({ id: true });
//   export type InsertPost = z.infer<typeof insertPostSchema>;
//   export type Post = typeof postsTable.$inferSelect;

import { jsonb, pgTable, text, timestamp, integer, boolean, serial, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const appUsers = pgTable("app_users", {
  clerkUserId: text("clerk_user_id").primaryKey(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const companySettings = pgTable("company_settings", {
  id: integer("id").primaryKey().default(1),
  legalName: text("legal_name").notNull().default("QAFILAT AL-QASWA COMPANY"),
  legalNameAr: text("legal_name_ar").notNull().default("شركة قافلة القصواء"),
  crNumber: text("cr_number").notNull().default("7004012592"),
  vatNumber: text("vat_number").notNull().default("314976987800003"),
  buildingNumber: text("building_number").notNull().default(""),
  street: text("street").notNull().default("Main Street"),
  district: text("district").notNull().default("Al-Manshiyah"),
  city: text("city").notNull().default("Tabuk"),
  postalCode: text("postal_code").notNull().default("47912"),
  country: text("country").notNull().default("Saudi Arabia"),
  additionalAddress: text("additional_address").notNull().default(""),
  logoObjectPath: text("logo_object_path"),
  invoicePrefix: text("invoice_prefix").notNull().default("INV"),
  nextInvoiceSequence: integer("next_invoice_sequence").notNull().default(1),
  defaultCurrency: text("default_currency").notNull().default("SAR"),
  defaultVatRate: jsonb("default_vat_rate").notNull().default(15),
  defaultPaymentMethod: text("default_payment_method").notNull().default("Bank Transfer"),
  paymentTerms: text("payment_terms").notNull().default(""),
  invoiceLanguage: text("invoice_language").notNull().default("bilingual"),
  vatRegistered: boolean("vat_registered").notNull().default(true),
  vatRates: jsonb("vat_rates").notNull().default([{ code: "standard", name: "VAT 15%", rate: 15 }]),
  vatCategories: jsonb("vat_categories").notNull().default([]),
  exemptionReasons: jsonb("exemption_reasons").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const companySettingsAudit = pgTable("company_settings_audit", {
  id: serial("id").primaryKey(),
  actorClerkUserId: text("actor_clerk_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  beforeSnapshot: jsonb("before_snapshot").notNull(),
  afterSnapshot: jsonb("after_snapshot").notNull(),
});

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(), legalName: text("legal_name").notNull(), arabicName: text("arabic_name").notNull(),
  vatNumber: text("vat_number"), crNumber: text("cr_number"), buildingNumber: text("building_number").notNull(),
  street: text("street").notNull(), district: text("district").notNull(), city: text("city").notNull(),
  postalCode: text("postal_code").notNull(), country: text("country").notNull(), contactName: text("contact_name"),
  contactEmail: text("contact_email"), contactPhone: text("contact_phone"), active: boolean("active").notNull().default(true), ...timestamps,
});
export const productsServices = pgTable("products_services", {
  id: serial("id").primaryKey(), name: text("name").notNull(), arabicDescription: text("arabic_description").notNull(),
  englishDescription: text("english_description").notNull(), sku: text("sku").notNull().unique(), unit: text("unit").notNull(),
  unitPriceMinor: integer("unit_price_minor").notNull(), vatCategory: text("vat_category").notNull(),
  vatRate: numeric("vat_rate", { precision: 5, scale: 2 }).notNull(), active: boolean("active").notNull().default(true), ...timestamps,
});
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(), status: text("status").notNull().default("finalized"), invoiceNumber: text("invoice_number").notNull().unique(),
  customerId: integer("customer_id").notNull(), issueDate: timestamp("issue_date", { withTimezone: true }).notNull(),
  sellerSnapshot: jsonb("seller_snapshot").notNull(), customerSnapshot: jsonb("customer_snapshot").notNull(),
  currency: text("currency").notNull(), paymentMethod: text("payment_method").notNull(), paymentTerms: text("payment_terms").notNull(),
  invoiceLanguage: text("invoice_language").notNull(), notes: text("notes").notNull().default(""), subtotalMinor: integer("subtotal_minor").notNull(),
  taxMinor: integer("tax_minor").notNull(), totalMinor: integer("total_minor").notNull(), finalizedAt: timestamp("finalized_at", { withTimezone: true }).notNull(),
  finalizedBy: text("finalized_by").notNull(), ...timestamps,
});
export const reservedInvoiceNumbers = pgTable("reserved_invoice_numbers", {
  invoiceNumber: text("invoice_number").primaryKey(),
  reservedBy: text("reserved_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const invoiceLines = pgTable("invoice_lines", {
  id: serial("id").primaryKey(), invoiceId: integer("invoice_id").notNull(), productId: integer("product_id").notNull(),
  productSnapshot: jsonb("product_snapshot").notNull(), quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
  unitPriceMinor: integer("unit_price_minor").notNull(), vatRate: numeric("vat_rate", { precision: 5, scale: 2 }).notNull(),
  netMinor: integer("net_minor").notNull(), taxMinor: integer("tax_minor").notNull(), totalMinor: integer("total_minor").notNull(),
});
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(), invoiceId: integer("invoice_id").notNull(), amountMinor: integer("amount_minor").notNull(),
  method: text("method").notNull(), reference: text("reference"), paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
  recordedBy: text("recorded_by").notNull(), ...timestamps,
});

export const insertAppUserSchema = createInsertSchema(appUsers);
export type AppUser = typeof appUsers.$inferSelect;
export type CompanySettings = typeof companySettings.$inferSelect;
export type CompanySettingsAudit = typeof companySettingsAudit.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type ProductService = typeof productsServices.$inferSelect;