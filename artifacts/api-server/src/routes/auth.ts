import { Router, type IRouter, type Request } from "express";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  checkLoginThrottle,
  clearLoginFailures,
  createSessionToken,
  getOwnerUsername,
  recordLoginFailure,
  verifyOwnerCredentials,
  verifySessionToken,
} from "../lib/ownerAuth";

const authRouter: IRouter = Router();

function getClientIp(request: Request): string {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return request.ip || request.socket.remoteAddress || "unknown";
}

function isSecureRequest(request: Request): boolean {
  const proto = request.headers["x-forwarded-proto"];
  if (typeof proto === "string") {
    return proto.split(",")[0].trim() === "https";
  }
  return request.secure;
}

authRouter.get("/auth/me", (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const token = request.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = verifySessionToken(token);
  if (!session) {
    response.json({ authenticated: false, username: null });
    return;
  }
  response.json({ authenticated: true, username: session.username });
});

authRouter.post("/auth/login", (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const clientIp = getClientIp(request);
  const throttle = checkLoginThrottle(clientIp);

  if (!throttle.allowed) {
    response.setHeader("Retry-After", String(throttle.retryAfterSeconds));
    response.status(429).json({
      code: "TOO_MANY_ATTEMPTS",
      message: `Too many sign-in attempts. Please wait ${Math.ceil(throttle.retryAfterSeconds / 60)} minute(s) and try again.`,
    });
    return;
  }

  const rawUsername = request.body?.username;
  const rawPassword = request.body?.password;

  if (
    typeof rawUsername !== "string" ||
    typeof rawPassword !== "string" ||
    !rawUsername.trim() ||
    !rawPassword
  ) {
    recordLoginFailure(clientIp);
    response.status(400).json({
      code: "VALIDATION_ERROR",
      message: "Enter both your username and password.",
    });
    return;
  }

  if (!verifyOwnerCredentials(rawUsername, rawPassword)) {
    recordLoginFailure(clientIp);
    response.status(401).json({
      code: "INVALID_CREDENTIALS",
      message: "Invalid username or password.",
    });
    return;
  }

  clearLoginFailures(clientIp);
  const ownerUsername = getOwnerUsername();
  const token = createSessionToken(ownerUsername);

  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: SESSION_TTL_MS,
  });

  response.json({ authenticated: true, username: ownerUsername });
});

authRouter.post("/auth/logout", (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
  });
  response.json({ authenticated: false, username: null });
});

export default authRouter;
