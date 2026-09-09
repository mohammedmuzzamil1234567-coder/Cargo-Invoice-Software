import { z } from "zod";

export const shipmentItemSchema = z.object({
  id: z.string(),
  productId: z.number().nullable().default(null),
  descriptionEn: z.string().min(1, "Description is required"),
  descriptionAr: z.string().min(1, "Arabic description is required"),
  qty: z.number().min(1, "Quantity must be at least 1"),
  unitPrice: z.number().min(0, "Unit price must be positive"),
  taxableAmount: z.number(),
  vatAmount: z.number(),
  lineTotal: z.number(),
});

export type ShipmentItem = z.infer<typeof shipmentItemSchema>;

export const addressDetailsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  companyName: z.string().optional(),
  address: z.string().min(1, "Address is required"),
  contactNumber: z.string().min(1, "Contact is required"),
  country: z.string().min(1, "Country is required"),
  isVatRegistered: z.boolean().default(false),
  vatNumber: z.string().optional(),
});

export type AddressDetails = z.infer<typeof addressDetailsSchema>;

export const invoiceSchema = z.object({
  serverInvoiceId: z.number().nullable().default(null),
  status: z.enum(["draft", "calculated", "finalized"]).default("draft"),
  issueDate: z.string().nullable().default(null),
  customerId: z.number().nullable().default(null),
  companyLogo: z.string().optional(),
  companyNameEn: z.string(),
  companyNameAr: z.string(),
  companyAddressEn: z.string(),
  companyAddressAr: z.string(),
  companyPhone: z.string().optional(),
  companyEmail: z.string().optional(),
  companyWebsite: z.string().optional(),
  crNumber: z.string(),
  isVatRegistered: z.boolean(),
  vatNumber: z.string(),

  invoiceNumber: z.string().min(1, "Invoice number is required"),
  invoiceDate: z.date(),
  paymentMethod: z.string().min(1),
  currency: z.string().default("SAR"),
  vatRate: z.number().min(0).max(100).default(15),
  paymentTerms: z.string().default("Due on receipt"),
  invoiceLanguage: z.string().default("bilingual"),
  specialDelivery: z.string(),
  notes: z.string().optional(),
  whatsappMessage: z.string().max(1024).optional(),

  sender: addressDetailsSchema,
  receiver: addressDetailsSchema,

  items: z.array(shipmentItemSchema),

  subtotal: z.number(),
  totalVat: z.number(),
  grandTotal: z.number(),
});

export type Invoice = z.infer<typeof invoiceSchema>;

// Default initial state
export const defaultInvoice: Invoice = {
  serverInvoiceId: null,
  status: "draft",
  issueDate: null,
  customerId: null,
  companyLogo: undefined,
  companyNameEn: "QAFILAT AL-QASWA COMPANY",
  companyNameAr: "شركة قافلة القصواء",
  companyAddressEn: "Tabuk, Al-Manshiyah, Main Street, 47912",
  companyAddressAr: "تبوك، المنشية، الشارع العام، ٤٧٩١٢",
  companyPhone: "+966 54 886 1370",
  companyEmail: "info@qafilalogistics.com",
  companyWebsite: "www.qafilalogistics.com",
  crNumber: "7004012592",
  isVatRegistered: true,
  vatNumber: "314976987800003",

  invoiceNumber: "",
  invoiceDate: new Date(),
  paymentMethod: "Bank Transfer",
  currency: "SAR",
  vatRate: 15,
  paymentTerms: "Due on receipt",
  invoiceLanguage: "bilingual",
  specialDelivery: "Standard Cargo",
  notes: "Thank you for your business!\nشكراً لتعاملكم معنا!",
  whatsappMessage: "Dear Customer, please find your invoice attached. Thank you.",

  sender: {
    name: "",
    companyName: "",
    address: "",
    contactNumber: "",
    country: "Saudi Arabia",
    isVatRegistered: false,
    vatNumber: "",
  },
  receiver: {
    name: "",
    companyName: "",
    address: "",
    contactNumber: "",
    country: "Saudi Arabia",
    isVatRegistered: false,
    vatNumber: "",
  },

  items: [
    {
      id: "1",
      productId: null,
      descriptionEn: "",
      descriptionAr: "",
      qty: 1,
      unitPrice: 0,
      taxableAmount: 0,
      vatAmount: 0,
      lineTotal: 0,
    }
  ],

  subtotal: 0,
  totalVat: 0,
  grandTotal: 0,
};
