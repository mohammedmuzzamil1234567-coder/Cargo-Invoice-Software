import { getAuth } from "@clerk/express";
import { eq, sql } from "drizzle-orm";
import { db, appUsers, companySettings } from "@workspace/db";
import type { RequestHandler } from "express";

export type AuthenticatedRequest = Parameters<RequestHandler>[0] & {
  userId?: string;
  appRole?: "administrator" | "user";
};

export const requireAuth: RequestHandler = async (req, res, next) => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const user = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(7483921)`);
      await tx.insert(companySettings).values({ id: 1 }).onConflictDoNothing();
      const inserted = await tx.insert(appUsers).values({ clerkUserId: userId, role: "user" })
        .onConflictDoNothing().returning();
      if (inserted[0]) {
        const count = await tx.select({ id: appUsers.clerkUserId }).from(appUsers);
        if (count.length === 1) {
          return (await tx.update(appUsers).set({ role: "administrator", updatedAt: new Date() })
            .where(eq(appUsers.clerkUserId, userId)).returning())[0];
        }
        return inserted[0];
      }
      return (await tx.select().from(appUsers).where(eq(appUsers.clerkUserId, userId)))[0];
    });
    if (!user) { res.status(500).json({ error: "Unable to provision user" }); return; }
    (req as AuthenticatedRequest).userId = userId;
    (req as AuthenticatedRequest).appRole = user.role as "administrator" | "user";
    next();
    return;
  } catch (error) {
    req.log.error({ err: error }, "Failed to provision authenticated user");
    res.status(500).json({ error: "Authentication initialization failed" });
    return;
  }
};

export const requireAdministrator: RequestHandler = (req, res, next) => {
  if ((req as AuthenticatedRequest).appRole !== "administrator") { res.status(403).json({ error: "Administrator role required" }); return; }
  next();
};