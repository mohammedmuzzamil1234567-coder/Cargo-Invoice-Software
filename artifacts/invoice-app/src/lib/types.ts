import { z } from "zod";

export const shipmentItemSchema = z.object({
  id: z.string(),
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
  paymentMethod: z.enum(["COD", "Bank Transfer", "Credit", "Cash"]),
  specialDelivery: z.string(),
  notes: z.string().optional(),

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
  companyLogo: undefined,
  companyNameEn: "QAFILA AL QASWA TRANSPORTATION CO",
  companyNameAr: "شركة قافلة القصواء للنقليات",
  companyAddressEn: "4807 Al Tarif, Al Aziziyah District\nRiyadh 14514, Saudi Arabia",
  companyAddressAr: "٤٨٠٧ التعريف، حي العزيزية\nالرياض ١٤٥١٤، المملكة العربية السعودية",
  companyPhone: "+966 50 123 4567",
  companyEmail: "info@qafilalogistics.com",
  companyWebsite: "www.qafilalogistics.com",
  crNumber: "7004012592",
  isVatRegistered: true,
  vatNumber: "300123456700003",

  invoiceNumber: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
  invoiceDate: new Date(),
  paymentMethod: "Bank Transfer",
  specialDelivery: "Standard Cargo",
  notes: "Thank you for your business!\nشكراً لتعاملكم معنا!",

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
      descriptionEn: "Cargo Transport - Pallets",
      descriptionAr: "نقل بضائع - منصات",
      qty: 1,
      unitPrice: 1500,
      taxableAmount: 1500,
      vatAmount: 225,
      lineTotal: 1725,
    }
  ],

  subtotal: 1500,
  totalVat: 225,
  grandTotal: 1725,
};
