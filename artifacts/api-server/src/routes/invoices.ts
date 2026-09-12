import { and, desc, eq, gte, ilike, lte, or } from "drizzle-orm";
import { Router, type IRouter, type Response } from "express";
import {
  CreateInvoiceBody,
  CreateInvoiceResponse,
  DeleteInvoiceParams,
  GetInvoiceParams,
  GetInvoiceResponse,
  ListInvoicesQueryParams,
  ListInvoicesResponse,
  ReplaceInvoiceBody,
  ReplaceInvoiceParams,
  ReplaceInvoiceResponse,
  UpdateInvoicePaymentStatusBody,
  UpdateInvoicePaymentStatusParams,
  UpdateInvoicePaymentStatusResponse,
} from "@workspace/api-zod";
import { db, invoicesTable } from "@workspace/db";
import {
  getAuthenticatedUserId,
  requireAuth,
} from "../middlewares/requireAuth";

const invoiceRouter: IRouter = Router();
const paymentStatuses = new Set(["PAID", "UNPAID"]);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request validation failed.";
}

function parseDate(value: string | undefined, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${field} must be an ISO date (YYYY-MM-DD).`);
  }
  return value;
}

function toResponse(record: typeof invoicesTable.$inferSelect) {
  return {
    id: record.id,
    ownerId: record.ownerId,
    invoiceNumber: record.invoiceNumber,
    invoiceDate: record.invoiceDate,
    customerName: record.customerName,
    customerPhone: record.customerPhone ?? undefined,
    customerVatNumber: record.customerVatNumber ?? undefined,
    subtotal: Number(record.subtotal),
    vat: Number(record.vat),
    grandTotal: Number(record.grandTotal),
    paymentStatus: record.paymentStatus,
    invoiceJson: record.invoiceJson,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function validationError(response: Response, error: unknown) {
  response.status(400).json({
    code: "VALIDATION_ERROR",
    message: errorMessage(error),
  });
}

invoiceRouter.get("/invoices", requireAuth, async (request, response) => {
  try {
    const userId = getAuthenticatedUserId(request);
    const query = ListInvoicesQueryParams.parse(request.query);
    const dateFrom = parseDate(query.dateFrom, "dateFrom");
    const dateTo = parseDate(query.dateTo, "dateTo");
    const filters = [eq(invoicesTable.ownerId, userId)];

    if (query.status) {
      filters.push(eq(invoicesTable.paymentStatus, query.status));
    }
    if (dateFrom) {
      filters.push(gte(invoicesTable.invoiceDate, dateFrom));
    }
    if (dateTo) {
      filters.push(lte(invoicesTable.invoiceDate, dateTo));
    }
    const search = query.search?.trim();
    if (search) {
      filters.push(
        or(
          ilike(invoicesTable.invoiceNumber, `%${search}%`),
          ilike(invoicesTable.customerName, `%${search}%`),
          ilike(invoicesTable.customerPhone, `%${search}%`),
        )!,
      );
    }
    const customer = query.customer?.trim();
    if (customer) {
      filters.push(
        or(
          ilike(invoicesTable.customerName, `%${customer}%`),
          ilike(invoicesTable.customerPhone, `%${customer}%`),
        )!,
      );
    }

    const [records, allOwnerRecords] = await Promise.all([
      db
        .select()
        .from(invoicesTable)
        .where(and(...filters))
        .orderBy(desc(invoicesTable.invoiceDate), desc(invoicesTable.createdAt)),
      db
        .select()
        .from(invoicesTable)
        .where(eq(invoicesTable.ownerId, userId)),
    ]);
    const invoices = records.map(toResponse);
    const allInvoices = allOwnerRecords.map(toResponse);
    const paidInvoices = allInvoices.filter(
      (invoice) => invoice.paymentStatus === "PAID",
    );
    const unpaidInvoices = allInvoices.filter(
      (invoice) => invoice.paymentStatus === "UNPAID",
    );
    const summary = {
      totalInvoices: allInvoices.length,
      paidInvoices: paidInvoices.length,
      unpaidInvoices: unpaidInvoices.length,
      totalInvoicedAmount: allInvoices.reduce(
        (sum, invoice) => sum + invoice.grandTotal,
        0,
      ),
      totalPaidAmount: paidInvoices.reduce(
        (sum, invoice) => sum + invoice.grandTotal,
        0,
      ),
      totalUnpaidAmount: unpaidInvoices.reduce(
        (sum, invoice) => sum + invoice.grandTotal,
        0,
      ),
    };
    response.json(ListInvoicesResponse.parse({ invoices, summary }));
  } catch (error) {
    validationError(response, error);
  }
});

invoiceRouter.post("/invoices", requireAuth, async (request, response) => {
  try {
    const userId = getAuthenticatedUserId(request);
    const body = CreateInvoiceBody.parse(request.body);
    const existing = await db
      .select()
      .from(invoicesTable)
      .where(
        and(
          eq(invoicesTable.ownerId, userId),
          eq(invoicesTable.invoiceNumber, body.invoiceNumber),
        ),
      )
      .limit(1);
    if (existing[0]) {
      response.status(200).json(CreateInvoiceResponse.parse(toResponse(existing[0])));
      return;
    }

    const inserted = await db
      .insert(invoicesTable)
      .values({
        ownerId: userId,
        invoiceNumber: body.invoiceNumber,
        invoiceDate: body.invoiceDate.toISOString().slice(0, 10),
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        customerVatNumber: body.customerVatNumber,
        subtotal: String(body.subtotal),
        vat: String(body.vat),
        grandTotal: String(body.grandTotal),
        paymentStatus: body.paymentStatus ?? "UNPAID",
        invoiceJson: body.invoiceJson,
      })
      .returning();
    response.status(201).json(CreateInvoiceResponse.parse(toResponse(inserted[0])));
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      const userId = getAuthenticatedUserId(request);
      const body = CreateInvoiceBody.safeParse(request.body);
      if (body.success) {
        const existing = await db
          .select()
          .from(invoicesTable)
          .where(
            and(
              eq(invoicesTable.ownerId, userId),
              eq(invoicesTable.invoiceNumber, body.data.invoiceNumber),
            ),
          )
          .limit(1);
        if (existing[0]) {
          response.status(200).json(CreateInvoiceResponse.parse(toResponse(existing[0])));
          return;
        }
      }
      response.status(409).json({
        code: "CONFLICT",
        message: "Invoice number already exists.",
      });
      return;
    }
    validationError(response, error);
  }
});

invoiceRouter.get("/invoices/:id", requireAuth, async (request, response) => {
  try {
    const userId = getAuthenticatedUserId(request);
    const { id } = GetInvoiceParams.parse(request.params);
    const records = await db
      .select()
      .from(invoicesTable)
      .where(and(eq(invoicesTable.id, id), eq(invoicesTable.ownerId, userId)))
      .limit(1);
    if (!records[0]) {
      response.status(404).json({ code: "NOT_FOUND", message: "Invoice not found." });
      return;
    }
    response.json(GetInvoiceResponse.parse(toResponse(records[0])));
  } catch (error) {
    validationError(response, error);
  }
});

invoiceRouter.put("/invoices/:id", requireAuth, async (request, response) => {
  try {
    const userId = getAuthenticatedUserId(request);
    const { id } = ReplaceInvoiceParams.parse(request.params);
    const body = ReplaceInvoiceBody.parse(request.body);
    const updated = await db
      .update(invoicesTable)
      .set({
        invoiceNumber: body.invoiceNumber,
        invoiceDate: body.invoiceDate.toISOString().slice(0, 10),
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        customerVatNumber: body.customerVatNumber,
        subtotal: String(body.subtotal),
        vat: String(body.vat),
        grandTotal: String(body.grandTotal),
        paymentStatus: body.paymentStatus ?? "UNPAID",
        invoiceJson: body.invoiceJson,
        updatedAt: new Date(),
      })
      .where(and(eq(invoicesTable.id, id), eq(invoicesTable.ownerId, userId)))
      .returning();
    if (!updated[0]) {
      response.status(404).json({ code: "NOT_FOUND", message: "Invoice not found." });
      return;
    }
    response.json(ReplaceInvoiceResponse.parse(toResponse(updated[0])));
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      response.status(409).json({
        code: "CONFLICT",
        message: "Invoice number already exists.",
      });
      return;
    }
    validationError(response, error);
  }
});

invoiceRouter.patch(
  "/invoices/:id/status",
  requireAuth,
  async (request, response) => {
    try {
      const userId = getAuthenticatedUserId(request);
      const { id } = UpdateInvoicePaymentStatusParams.parse(request.params);
      const body = UpdateInvoicePaymentStatusBody.parse(request.body);
      if (!paymentStatuses.has(body.paymentStatus)) {
        validationError(response, new Error("Invalid payment status."));
        return;
      }
      const updated = await db
        .update(invoicesTable)
        .set({ paymentStatus: body.paymentStatus, updatedAt: new Date() })
        .where(and(eq(invoicesTable.id, id), eq(invoicesTable.ownerId, userId)))
        .returning();
      if (!updated[0]) {
        response.status(404).json({ code: "NOT_FOUND", message: "Invoice not found." });
        return;
      }
      response.json(
        UpdateInvoicePaymentStatusResponse.parse(toResponse(updated[0])),
      );
    } catch (error) {
      validationError(response, error);
    }
  },
);

invoiceRouter.delete("/invoices/:id", requireAuth, async (request, response) => {
  try {
    const userId = getAuthenticatedUserId(request);
    const { id } = DeleteInvoiceParams.parse(request.params);
    const deleted = await db
      .delete(invoicesTable)
      .where(and(eq(invoicesTable.id, id), eq(invoicesTable.ownerId, userId)))
      .returning({ id: invoicesTable.id });
    if (!deleted[0]) {
      response.status(404).json({ code: "NOT_FOUND", message: "Invoice not found." });
      return;
    }
    response.status(204).send();
  } catch (error) {
    validationError(response, error);
  }
});

export default invoiceRouter;