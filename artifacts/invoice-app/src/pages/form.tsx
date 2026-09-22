import React, { useEffect } from "react";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useInvoice } from "@/lib/invoice-context";
import { invoiceSchema, Invoice } from "@/lib/types";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, FileText, Building2, Upload, X, ImageIcon, MessageCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function FormPage() {
  const {
    invoice,
    setInvoice,
    selectedInvoiceId,
    invoiceCompleted,
    startNextInvoice,
  } = useInvoice();
  const [, setLocation] = useLocation();

  const form = useForm<Invoice>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: invoice,
  });

  const { control, handleSubmit, setValue, register, reset, watch } = form;
  const companyLogo = watch("companyLogo");
  const logoInputRef = React.useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setValue("companyLogo", ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };
  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const items = useWatch({ control, name: "items" }) || [];
  const isVatRegistered = useWatch({ control, name: "isVatRegistered" });
  const senderVatRegistered = useWatch({ control, name: "sender.isVatRegistered" });
  const receiverVatRegistered = useWatch({ control, name: "receiver.isVatRegistered" });

  // Returning to invoice creation after completing a download always starts
  // exactly one fresh invoice, regardless of whether navigation used Back,
  // the brand link, browser history, or a page refresh.
  useEffect(() => {
    if (invoiceCompleted && !selectedInvoiceId) {
      startNextInvoice();
    }
  }, [invoiceCompleted, selectedInvoiceId, startNextInvoice]);

  // React Hook Form reads defaultValues only on mount. Keep it synchronized
  // when the context swaps a completed invoice for the next numbered draft.
  useEffect(() => {
    reset(invoice);
  }, [invoice, reset]);

  // Auto-calculate totals — update only computed fields to avoid interrupting user input
  useEffect(() => {
    let subtotal = 0;
    let totalVat = 0;

    items.forEach((item, i) => {
      const qty = parseFloat(String(item.qty)) || 0;
      const price = parseFloat(String(item.unitPrice)) || 0;
      const taxable = qty * price;
      const vat = isVatRegistered ? taxable * 0.15 : 0;
      const total = taxable + vat;

      subtotal += taxable;
      totalVat += vat;

      // Only write computed fields — never touch qty or unitPrice
      if (item.taxableAmount !== taxable) setValue(`items.${i}.taxableAmount`, taxable);
      if (item.vatAmount !== vat) setValue(`items.${i}.vatAmount`, vat);
      if (item.lineTotal !== total) setValue(`items.${i}.lineTotal`, total);
    });

    const grandTotal = subtotal + totalVat;
    if (form.getValues("subtotal") !== subtotal) setValue("subtotal", subtotal);
    if (form.getValues("totalVat") !== totalVat) setValue("totalVat", totalVat);
    if (form.getValues("grandTotal") !== grandTotal) setValue("grandTotal", grandTotal);

  }, [items, isVatRegistered, setValue, form]);

  const onSubmit = (data: Invoice) => {
    setInvoice(data);
    setLocation("/preview");
  };

  const formSubtotal = useWatch({ control, name: "subtotal" }) || 0;
  const formTotalVat = useWatch({ control, name: "totalVat" }) || 0;
  const formGrandTotal = useWatch({ control, name: "grandTotal" }) || 0;

  return (
    <div className="flex flex-col md:flex-row h-screen bg-muted/30 overflow-hidden">
      {/* Sidebar - Settings */}
      <aside className="w-full md:w-80 border-b md:border-b-0 md:border-r bg-card flex flex-col z-10 shrink-0 shadow-sm md:h-full max-h-[30vh] md:max-h-none overflow-hidden">
        <div className="p-6 bg-primary text-primary-foreground border-b border-primary/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">Qafilat Al-Qaswa Company</h1>
              <p className="text-xs text-primary-foreground/70 font-arabic" dir="rtl">شركة قافلة القصواء</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wider">Company Identity</h3>
              <Form {...form}>
                <div className="space-y-4">
                  {/* Logo Upload */}
                  <div>
                    <p className="text-sm font-medium mb-2 text-foreground">Company Logo</p>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                    {companyLogo ? (
                      <div className="relative group rounded-lg border border-border overflow-hidden bg-white">
                        <img
                          src={companyLogo}
                          alt="Company logo"
                          className="w-full h-24 object-contain p-2"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => logoInputRef.current?.click()}
                            className="text-white bg-white/20 hover:bg-white/30 rounded px-2 py-1 text-xs font-medium flex items-center gap-1"
                          >
                            <Upload className="w-3 h-3" /> Change
                          </button>
                          <button
                            type="button"
                            onClick={() => setValue("companyLogo", undefined)}
                            className="text-white bg-red-500/70 hover:bg-red-500/90 rounded px-2 py-1 text-xs font-medium flex items-center gap-1"
                          >
                            <X className="w-3 h-3" /> Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="w-full h-24 rounded-lg border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary"
                      >
                        <ImageIcon className="w-7 h-7 opacity-50" />
                        <span className="text-xs font-medium">Upload Logo</span>
                        <span className="text-[10px] opacity-60">PNG, JPG, SVG</span>
                      </button>
                    )}
                  </div>

                  <FormField control={control} name="companyNameEn" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name (EN)</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={control} name="companyNameAr" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name (AR)</FormLabel>
                      <FormControl><Input {...field} dir="rtl" className="font-arabic" /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={control} name="crNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel>CR Number</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
              </Form>
            </div>

            <Separator />

            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wider">Tax & VAT</h3>
              <Form {...form}>
                <div className="space-y-4">
                  <FormField control={control} name="isVatRegistered" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">VAT Registered</FormLabel>
                        <p className="text-xs text-muted-foreground">Generates Zatca QR Code</p>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )} />

                  {isVatRegistered && (
                    <FormField control={control} name="vatNumber" render={({ field }) => (
                      <FormItem className="animate-in fade-in slide-in-from-top-2">
                        <FormLabel>VAT Number</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                      </FormItem>
                    )} />
                  )}
                </div>
              </Form>
            </div>
          </div>
        </ScrollArea>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/70 bg-background/95 px-4 py-2 backdrop-blur md:px-8">
          <span className="text-xs font-semibold text-muted-foreground">Invoice workspace</span>
          <Link href="/invoices" className="text-xs font-bold text-primary hover:underline">View invoice history</Link>
        </div>
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="max-w-5xl mx-auto p-4 md:p-8 space-y-8">
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Invoice Details</h2>
                <p className="text-muted-foreground">Fill in the shipment details to generate the invoice.</p>
              </div>
              <div className="flex gap-3">
                <Button type="submit" size="lg" className="bg-primary hover:bg-primary/90 text-white shadow-md transition-all">
                  <FileText className="mr-2 h-4 w-4" />
                  Preview & Print
                </Button>
              </div>
            </div>

            {/* General Settings Card */}
            <Card className="border-border shadow-sm border-t-4 border-t-primary">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  General Info
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-4 gap-6">
                <FormField control={control} name="invoiceNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Number</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        inputMode="numeric"
                        autoComplete="off"
                        className="font-mono"
                        aria-label="Editable invoice number"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="invoiceDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        value={field.value ? format(field.value, 'yyyy-MM-dd') : ''}
                        onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="paymentMethod" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="COD">COD (Cash on Delivery)</SelectItem>
                        <SelectItem value="CASH">CASH</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={control} name="specialDelivery" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Special Delivery Notes</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Standard Cargo" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* WhatsApp delivery settings — never rendered in the invoice/PDF */}
            <Card className="border-emerald-200 shadow-sm overflow-hidden">
              <CardHeader className="bg-emerald-50 pb-4">
                <CardTitle className="text-lg flex items-center gap-2 text-emerald-800">
                  <MessageCircle className="w-5 h-5" />
                  WhatsApp Invoice Delivery
                </CardTitle>
                <CardDescription>
                  The receiver contact number is used when opening a specific WhatsApp chat. This message will not appear on the invoice PDF.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <FormField control={control} name="whatsappMessage" render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp Message</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        className="resize-none h-20"
                        placeholder="Dear Customer, please find your invoice attached. Thank you."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* Sender / Receiver Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Sender */}
              <Card className="border-border shadow-sm overflow-hidden">
                <div className="bg-secondary/10 px-6 py-3 border-b">
                  <h3 className="font-semibold text-secondary-foreground flex items-center justify-between">
                    <span>Sender Details</span>
                    <span className="font-arabic text-sm" dir="rtl">بيانات المرسل</span>
                  </h3>
                </div>
                <CardContent className="p-6 space-y-4">
                  <FormField control={control} name="sender.name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} placeholder="Contact person name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={control} name="sender.companyName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Company Name</FormLabel>
                      <FormControl><Input {...field} placeholder="Company or organization name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={control} name="sender.contactNumber" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Number</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={control} name="sender.country" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={control} name="sender.address" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl><Textarea {...field} className="resize-none h-20" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  {/* Sender VAT */}
                  <div className="pt-2 border-t border-border/60 space-y-3">
                    <FormField control={control} name="sender.isVatRegistered" render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-md border px-4 py-2.5 bg-muted/30">
                        <div>
                          <FormLabel className="text-sm font-medium cursor-pointer">Sender VAT Registered</FormLabel>
                          <p className="text-xs text-muted-foreground font-arabic" dir="rtl">مسجل ضريبة قيمة مضافة</p>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )} />
                    {senderVatRegistered && (
                      <FormField control={control} name="sender.vatNumber" render={({ field }) => (
                        <FormItem className="animate-in fade-in slide-in-from-top-1">
                          <FormLabel>Sender VAT Number</FormLabel>
                          <FormControl><Input {...field} placeholder="e.g. 300123456700003" className="font-mono" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Receiver */}
              <Card className="border-border shadow-sm overflow-hidden">
                <div className="bg-primary/5 px-6 py-3 border-b">
                  <h3 className="font-semibold text-primary flex items-center justify-between">
                    <span>Receiver Details</span>
                    <span className="font-arabic text-sm" dir="rtl">بيانات المستلم</span>
                  </h3>
                </div>
                <CardContent className="p-6 space-y-4">
                  <FormField control={control} name="receiver.name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} placeholder="Contact person name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={control} name="receiver.companyName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Company Name</FormLabel>
                      <FormControl><Input {...field} placeholder="Company or organization name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={control} name="receiver.contactNumber" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Number</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={control} name="receiver.country" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={control} name="receiver.address" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl><Textarea {...field} className="resize-none h-20" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  {/* Receiver VAT */}
                  <div className="pt-2 border-t border-border/60 space-y-3">
                    <FormField control={control} name="receiver.isVatRegistered" render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-md border px-4 py-2.5 bg-muted/30">
                        <div>
                          <FormLabel className="text-sm font-medium cursor-pointer">Receiver VAT Registered</FormLabel>
                          <p className="text-xs text-muted-foreground font-arabic" dir="rtl">مسجل ضريبة قيمة مضافة</p>
                        </div>
                        <FormControl>
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                      </FormItem>
                    )} />
                    {receiverVatRegistered && (
                      <FormField control={control} name="receiver.vatNumber" render={({ field }) => (
                        <FormItem className="animate-in fade-in slide-in-from-top-1">
                          <FormLabel>Receiver VAT Number</FormLabel>
                          <FormControl><Input {...field} placeholder="e.g. 300123456700003" className="font-mono" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Shipment Items Table */}
            <Card className="border-border shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between bg-muted/30 pb-4">
                <div>
                  <CardTitle className="text-lg">Shipment Items</CardTitle>
                  <CardDescription>Add services or cargo items. Prices in SAR.</CardDescription>
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => append({
                    id: Math.random().toString(),
                    descriptionEn: "",
                    descriptionAr: "",
                    qty: 1,
                    unitPrice: 0,
                    taxableAmount: 0,
                    vatAmount: 0,
                    lineTotal: 0
                  })}
                  className="border-primary text-primary hover:bg-primary/10"
                >
                  <Plus className="w-4 h-4 mr-2" /> Add Item
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                      <tr>
                        <th className="px-4 py-3 w-[25%]">Description (EN)</th>
                        <th className="px-4 py-3 w-[25%] text-right font-arabic" dir="rtl">الوصف (AR)</th>
                        <th className="px-4 py-3 w-[10%]">Qty</th>
                        <th className="px-4 py-3 w-[15%]">Unit Price</th>
                        <th className="px-4 py-3 w-[15%]">Line Total</th>
                        <th className="px-4 py-3 w-[10%] text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {fields.map((field, index) => (
                        <tr key={field.id} className="group hover:bg-muted/20 transition-colors">
                          <td className="p-3 align-top">
                            <Input {...register(`items.${index}.descriptionEn`)} placeholder="Item description..." className="border-transparent group-hover:border-input focus:border-ring bg-transparent" />
                          </td>
                          <td className="p-3 align-top">
                            <Input {...register(`items.${index}.descriptionAr`)} placeholder="وصف العنصر..." dir="rtl" className="font-arabic border-transparent group-hover:border-input focus:border-ring bg-transparent text-right" />
                          </td>
                          <td className="p-3 align-top">
                            <Input 
                              type="text"
                              inputMode="numeric"
                              {...register(`items.${index}.qty`, {
                                setValueAs: (v) => { const n = parseInt(String(v), 10); return isNaN(n) ? 0 : n; }
                              })} 
                              className="border-transparent group-hover:border-input focus:border-ring bg-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" 
                            />
                          </td>
                          <td className="p-3 align-top">
                            <Input 
                              type="text"
                              inputMode="decimal"
                              {...register(`items.${index}.unitPrice`, {
                                setValueAs: (v) => {
                                  const s = String(v).trim();
                                  // Allow partial decimals like "1." or "1.0" during typing
                                  if (s === '' || s === '.' ) return 0;
                                  const n = parseFloat(s);
                                  return isNaN(n) ? 0 : n;
                                }
                              })} 
                              className="border-transparent group-hover:border-input focus:border-ring bg-transparent [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" 
                            />
                          </td>
                          <td className="p-3 align-top pt-5 font-mono text-right pr-6">
                            {(items[index]?.lineTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 align-top text-center pt-4">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => remove(index)}
                              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary Section */}
                <div className="bg-muted/10 p-6 flex justify-end border-t">
                  <div className="w-full max-w-sm space-y-3">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="font-mono">{formSubtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR</span>
                    </div>
                    {isVatRegistered && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total VAT (15%)</span>
                        <span className="font-mono">{formTotalVat.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-lg font-bold text-foreground">
                      <span>Grand Total</span>
                      <span className="font-mono text-primary">{formGrandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Notes Card */}
            <Card className="border-border shadow-sm">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>Notes</span>
                  <span className="font-arabic text-sm font-normal text-muted-foreground" dir="rtl">ملاحظات</span>
                </CardTitle>
                <CardDescription>Appears on the printed invoice (e.g. thank you message, payment instructions).</CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <FormField control={control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea
                        {...field}
                        className="resize-none h-20 font-arabic"
                        placeholder={"Thank you for your business!\nشكراً لتعاملكم معنا!"}
                      />
                    </FormControl>
                  </FormItem>
                )} />
              </CardContent>
            </Card>

            {/* Mobile Actions */}
            <div className="md:hidden pb-12 pt-4 flex gap-4">
              <Button type="submit" className="w-full bg-primary" size="lg">Preview Invoice</Button>
            </div>

          </form>
        </Form>
      </main>
    </div>
  );
}
