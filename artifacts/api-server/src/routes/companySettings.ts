import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { db, companySettings, companySettingsAudit, reservedInvoiceNumbers } from "@workspace/db";
import { GetCompanySettingsResponse, UpdateCompanySettingsBody, GetCompanySettingsAuditResponse, GetCurrentUserResponse, ReserveInvoiceNumberResponse } from "@workspace/api-zod";
import { requireAdministrator, requireAuth, type AuthenticatedRequest } from "../middlewares/auth";

const router = Router();
const load = async () => (await db.select().from(companySettings).where(eq(companySettings.id, 1)))[0];
const publicSettings = (row: any) => {
  const { id, updatedAt, ...settings } = row;
  return settings;
};

router.get("/company-settings", requireAuth, async (req, res) => {
  const row = await load();
  if (!row) { res.status(503).json({ error: "Company settings are not initialized" }); return; }
  res.json(GetCompanySettingsResponse.parse({ settings: publicSettings(row), role: (req as AuthenticatedRequest).appRole }));
});

router.patch("/company-settings", requireAuth, requireAdministrator, async (req, res) => {
  const parsed = UpdateCompanySettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid company settings", details: parsed.error.flatten() }); return; }
  try {
    const result = await db.transaction(async (tx) => {
      const before = (await tx.select().from(companySettings).where(eq(companySettings.id, 1)))[0];
      if (!before) throw new Error("Company settings are not initialized");
      const after = (await tx.update(companySettings).set({ ...parsed.data, updatedAt: new Date() }).where(eq(companySettings.id, 1)).returning())[0];
      await tx.insert(companySettingsAudit).values({
        actorClerkUserId: (req as AuthenticatedRequest).userId!,
        beforeSnapshot: publicSettings(before),
        afterSnapshot: publicSettings(after),
      });
      return after;
    });
    res.json({ settings: publicSettings(result), role: "administrator" });
  } catch (error) {
    req.log.error({ err: error }, "Failed to update company settings");
    res.status(500).json({ error: "Failed to update company settings" });
    return;
  }
});

router.get("/company-settings/audit", requireAuth, requireAdministrator, async (req, res) => {
  const rows = await db.select().from(companySettingsAudit).orderBy(desc(companySettingsAudit.createdAt)).limit(100);
  res.json(GetCompanySettingsAuditResponse.parse(rows));
});

router.post("/company-settings/reserve-invoice-number", requireAuth, async (req, res) => {
  try {
    const result = await db.transaction(async (tx) => {
      const current = (await tx.select().from(companySettings)
        .where(eq(companySettings.id, 1)).for("update"))[0];
      if (!current) throw new Error("Company settings are not initialized");
      const sequence = current.nextInvoiceSequence;
      const updated = (await tx.update(companySettings)
        .set({ nextInvoiceSequence: sequence + 1, updatedAt: new Date() })
        .where(eq(companySettings.id, 1)).returning())[0];
      const invoiceNumber = `${current.invoicePrefix}${String(sequence).padStart(6, "0")}`;
      await tx.insert(reservedInvoiceNumbers).values({ invoiceNumber, reservedBy: (req as AuthenticatedRequest).userId! });
      return { invoiceNumber, prefix: current.invoicePrefix, sequence: updated.nextInvoiceSequence };
    });
    res.json(ReserveInvoiceNumberResponse.parse(result));
  } catch (error) {
    req.log.error({ err: error }, "Failed to reserve invoice number");
    res.status(500).json({ error: "Failed to reserve invoice number" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  res.json(GetCurrentUserResponse.parse({ clerkUserId: (req as AuthenticatedRequest).userId, role: (req as AuthenticatedRequest).appRole }));
});

export default router;