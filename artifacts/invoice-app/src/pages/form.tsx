import React from "react";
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
import { useCalculateInvoice, useListCustomers, useListProductsServices, type CalculationResult } from "@workspace/api-client-react";

export default function FormPage() {
  const { settingsLoading, settingsError, settingsReady, reserveError, retryReservation } = useInvoice();
  const [, setLocation] = useLocation();
  if (settingsLoading) return <div className="min-h-[100dvh] bg-background p-8"><div className="mx-auto max-w-3xl animate-pulse space-y-4"><div className="h-10 w-56 rounded bg-muted"/><div className="h-96 rounded-2xl bg-muted"/></div></div>;
  if (settingsError || !settingsReady) return <div className="p-8 text-center text-sm text-red-700">{reserveError || "Authoritative company settings are unavailable. Return to the dashboard and try again."}{reserveError && <button onClick={retryReservation} className="ml-3 rounded bg-primary px-3 py-1 text-white">Retry</button>}</div>;
  return <FormPageContent />;
}

function FormPageContent() {
  const { invoice, setInvoice } = useInvoice();
  const [, setLocation] = useLocation();
  const customers = useListCustomers();
  const products = useListProductsServices();
  const calculate = useCalculateInvoice();
  const [calculationError, setCalculationError] = React.useState("");

  const form = useForm<Invoice>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: invoice,
  });

  const { control, handleSubmit, setValue, register, watch } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const items = useWatch({ control, name: "items" }) || [];
  const isVatRegistered = useWatch({ control, name: "isVatRegistered" });
  const senderVatRegistered = useWatch({ control, name: "sender.isVatRegistered" });
  const receiverVatRegistered = useWatch({ control, name: "receiver.isVatRegistered" });

  const onSubmit = (data: Invoice) => {
    setCalculationError("");
    if (!data.customerId || data.items.some(item => !item.productId || item.qty <= 0)) {
      setCalculationError("Select a billing customer and an active product for every line.");
      return;
    }
    calculate.mutate({data: { customerId: data.customerId, notes: data.notes, lines: data.items.map(item => ({productId: item.productId!, quantity: item.qty}))}}, {
      onSuccess: (result: CalculationResult) => {
        const seller = result.sellerSnapshot;
        result.invoiceLanguage = result.invoiceLanguage as Invoice["invoiceLanguage"];
        const customer = result.customerSnapshot;
        const address = [customer.buildingNumber, customer.street, customer.district, customer.city, customer.postalCode, customer.country].join(", ");
        setInvoice({...data, status: "calculated", customerId: customer.id || data.customerId, companyNameEn: seller.legalName, companyNameAr: seller.legalNameAr, crNumber: seller.crNumber, vatNumber: seller.vatNumber, isVatRegistered: seller.vatRegistered, companyAddressEn: [seller.buildingNumber,seller.street,seller.district,seller.city,seller.postalCode,seller.country].join(", "), companyAddressAr: [seller.buildingNumber,seller.street,seller.district,seller.city,seller.postalCode,seller.country].join(", "), companyLogo: seller.logoObjectPath ? `/api/storage/objects/${seller.logoObjectPath.replace(/^\/objects\//, "")}` : undefined, currency: result.currency, paymentMethod: result.paymentMethod, paymentTerms: result.paymentTerms, invoiceLanguage: result.invoiceLanguage, receiver: {name: customer.contactName || customer.legalName, companyName: customer.legalName, address, contactNumber: customer.contactPhone || "", country: customer.country, isVatRegistered: Boolean(customer.vatNumber), vatNumber: customer.vatNumber || ""}, items: result.lines.map(line => ({id: String(line.productId), productId: line.productId, descriptionEn: line.productSnapshot.englishDescription, descriptionAr: line.productSnapshot.arabicDescription, qty: line.quantity, unitPrice: line.unitPriceMinor / 100, taxableAmount: line.netMinor / 100, vatAmount: line.taxMinor / 100, lineTotal: line.totalMinor / 100})), subtotal: result.subtotalMinor / 100, totalVat: result.taxMinor / 100, grandTotal: result.totalMinor / 100});
        setLocation("/invoices/preview");
      },
      onError: (error: any) => setCalculationError(error?.message || "Backend calculation failed."),
    });
  };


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
            <div className="rounded-xl border border-secondary/30 bg-secondary/10 p-4">
              <div className="flex items-start gap-3">
                {invoice.companyLogo ? <img src={invoice.companyLogo} alt="Saved company logo" className="h-12 w-12 rounded-lg bg-white object-contain p-1" /> : <Building2 className="mt-1 text-primary" />}
                <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Authoritative seller</p><p className="truncate font-semibold text-primary">{invoice.companyNameEn}</p><p dir="rtl" className="truncate font-arabic text-xs text-muted-foreground">{invoice.companyNameAr}</p><p className="mt-2 text-[11px] leading-4 text-muted-foreground">CR {invoice.crNumber} · VAT {invoice.vatNumber}</p><p className="text-[11px] text-muted-foreground">{invoice.companyAddressEn}</p><Link href="/company-settings" className="mt-3 inline-flex text-xs font-semibold text-primary hover:underline">Company Settings →</Link></div>
              </div>
            </div>
            <Separator />
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-4 uppercase tracking-wider">Tax Defaults</h3>
              <p className="text-xs leading-5 text-muted-foreground">VAT registration, rates, and seller tax identity are controlled by Company Settings and cannot be changed per invoice.</p>
              <Form {...form}><div className="mt-3 rounded-lg border bg-muted/30 p-3 text-sm"><span className="font-medium">VAT rate</span><span className="float-right font-mono">{invoice.vatRate}%</span></div></Form>
            </div>
          </div>
        </ScrollArea>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)} className="max-w-5xl mx-auto p-4 md:p-8 space-y-8">
            
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Invoice Details</h2>
                <p className="text-muted-foreground">Fill in the shipment details to generate the invoice.</p>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={calculate.isPending} size="lg" className="bg-primary hover:bg-primary/90 text-white shadow-md transition-all">
                  <FileText className="mr-2 h-4 w-4" />
                  Preview & Print
                </Button>
              </div>
            </div>
            {calculationError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{calculationError}</p>}

            {/* General Settings Card */}
            <Card className="border-border shadow-sm border-t-4 border-t-primary">
              <CardHeader className="bg-muted/30 pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  General Info
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-4 gap-6">
                <FormField control={control} name="customerId" render={({ field }) => (<FormItem><FormLabel>Billing customer</FormLabel><Select value={field.value ? String(field.value) : ""} onValueChange={value => { const customer = customers.data?.find(item => item.id === Number(value)); field.onChange(Number(value)); if (customer) setValue("receiver", {name: customer.contactName || customer.legalName, companyName: customer.legalName, address: [customer.buildingNumber, customer.street, customer.district, customer.city, customer.postalCode, customer.country].join(", "), contactNumber: customer.contactPhone || "", country: customer.country, isVatRegistered: Boolean(customer.vatNumber), vatNumber: customer.vatNumber || ""}); }}><FormControl><SelectTrigger><SelectValue placeholder={customers.isLoading ? "Loading customers…" : "Select customer"} /></SelectTrigger></FormControl><SelectContent>{(customers.data || []).filter(customer => customer.active).map(customer => <SelectItem key={customer.id} value={String(customer.id)}>{customer.legalName}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={control} name="invoiceNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Invoice Number</FormLabel>
                    <FormControl><Input {...field} readOnly disabled className="font-mono" /></FormControl>
                    <p className="text-xs text-muted-foreground">Reserved by the backend; invoice numbering cannot be changed here.</p>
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
                    <Select disabled value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                        <SelectItem value="COD">COD (Cash on Delivery)</SelectItem>
                        <SelectItem value="CASH">CASH</SelectItem>
                        {!["Bank Transfer","COD","CASH"].includes(field.value) && <SelectItem value={field.value}>{field.value}</SelectItem>}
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
                  <CardDescription>Add services or cargo items. Prices in {invoice.currency}.</CardDescription>
                </div>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={() => append({
                    id: Math.random().toString(),
                    productId: null,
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
                            <select aria-label="Select product or service" value={items[index]?.productId ? String(items[index].productId) : ""} onChange={e => { const product = products.data?.find(item => item.id === Number(e.target.value)); if (product) { setValue(`items.${index}.productId`, product.id!); setValue(`items.${index}.descriptionEn`, product.englishDescription || product.name); setValue(`items.${index}.descriptionAr`, product.arabicDescription); setValue(`items.${index}.unitPrice`, product.unitPriceMinor / 100); setValue("vatRate", product.vatRate); } }} className="mb-2 w-full rounded border p-2 text-xs"><option value="">Select active product</option>{(products.data || []).filter(product => product.active).map(product => <option key={product.id} value={product.id}>{product.name} · {product.sku}</option>)}</select>
                            <Input disabled {...register(`items.${index}.descriptionEn`)} placeholder="Selected product description" className="border-transparent bg-muted/30" />
                          </td>
                          <td className="p-3 align-top">
                            <Input disabled {...register(`items.${index}.descriptionAr`)} placeholder="وصف المنتج المحدد" dir="rtl" className="font-arabic border-transparent bg-muted/30 text-right" />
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
                              disabled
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
                      <span>Subtotal <small className="text-muted-foreground">(Calculated by server)</small></span>
                      <span className="font-mono">—</span>
                    </div>
                    {isVatRegistered && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total VAT ({invoice.vatRate}%)</span>
                        <span className="font-mono">—</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between text-lg font-bold text-foreground">
                      <span>Grand Total <small className="text-muted-foreground">(Calculated by server)</small></span>
                      <span className="font-mono text-primary">—</span>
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
