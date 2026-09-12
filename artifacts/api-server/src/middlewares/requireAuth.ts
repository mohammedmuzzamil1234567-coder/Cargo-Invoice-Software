import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

export type AuthenticatedRequest = Parameters<RequestHandler>[0] & {
  userId: string;
};

export const requireAuth: RequestHandler = (request, response, next) => {
  const auth = getAuth(request);
  const candidate = auth?.sessionClaims?.userId || auth?.userId;
  const userId = typeof candidate === "string" ? candidate : undefined;

  if (!userId) {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
    return;
  }

  (request as AuthenticatedRequest).userId = userId;
  next();
};

export function getAuthenticatedUserId(request: Parameters<RequestHandler>[0]) {
  return (request as AuthenticatedRequest).userId;
}