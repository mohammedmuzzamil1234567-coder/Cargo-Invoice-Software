import type { RequestHandler } from "express";
import { SESSION_COOKIE_NAME, verifySessionToken } from "../lib/ownerAuth";

export type AuthenticatedRequest = Parameters<RequestHandler>[0] & {
  userId: string;
  username: string;
};

export const requireAuth: RequestHandler = (request, response, next) => {
  const token = request.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = verifySessionToken(token);

  if (!session) {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
    return;
  }

  const authed = request as AuthenticatedRequest;
  authed.userId = session.userId;
  authed.username = session.username;
  next();
};

export function getAuthenticatedUserId(request: Parameters<RequestHandler>[0]) {
  return (request as AuthenticatedRequest).userId;
}
