import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function getSafeRedirectPath(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("redirect_url");
    if (!raw) return "/";
    const parsed = new URL(raw, window.location.origin);
    if (parsed.origin !== window.location.origin) return "/";
    let path = parsed.pathname + parsed.search;
    if (basePath && path.startsWith(basePath)) {
      path = path.slice(basePath.length) || "/";
    }
    if (path.startsWith("/sign-in")) return "/";
    return path || "/";
  } catch {
    return "/";
  }
}

export default function SignInPage() {
  const { login, isSignedIn } = useAuth();
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isSignedIn) {
    const target = getSafeRedirectPath();
    window.setTimeout(() => setLocation(target, { replace: true }), 0);
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Enter both your username and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await login(username, password);
      setLocation(getSafeRedirectPath(), { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid username or password.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f3] px-4 py-8">
      <div className="w-full max-w-[420px] rounded-2xl border border-[#dce8de] bg-[#fbfdfb] p-8 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <img
            src={`${import.meta.env.BASE_URL}qaswa-logo.png`}
            alt="Qafilat Al-Qaswa Company"
            className="h-16 w-auto object-contain"
          />
          <h1 className="mt-4 text-2xl font-black tracking-tight text-[#173b2d]">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[#5e7065]">
            Sign in to your Qafilat Al-Qaswa invoice desk.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#e8c9c2] bg-[#fff8f5] px-3.5 py-3 text-sm text-[#9b4839]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label
              htmlFor="owner-username"
              className="text-sm font-semibold text-[#173b2d]"
            >
              Username
            </Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74877c]" />
              <Input
                id="owner-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                disabled={isSubmitting}
                className="h-11 rounded-xl border-[#cfddd1] bg-[#f5faf5] pl-9 text-[#173b2d] focus-visible:ring-[#165c43]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="owner-password"
              className="text-sm font-semibold text-[#173b2d]"
            >
              Password
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74877c]" />
              <Input
                id="owner-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={isSubmitting}
                className="h-11 rounded-xl border-[#cfddd1] bg-[#f5faf5] pl-9 pr-10 text-[#173b2d] focus-visible:ring-[#165c43]"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#74877c] hover:bg-[#e8f2ea] hover:text-[#173b2d]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 h-11 w-full rounded-xl bg-[#165c43] text-sm font-semibold text-white shadow-md hover:bg-[#0f4c37]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
