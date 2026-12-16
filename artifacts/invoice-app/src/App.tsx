import { useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, Router as WouterRouter, useLocation } from "wouter";
import NotFound from "@/pages/not-found";
import FormPage from "@/pages/form";
import PreviewPage from "@/pages/preview";
import InvoicesPage from "@/pages/invoices";
import SignInPage from "@/pages/sign-in";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { InvoiceProvider } from "@/lib/invoice-context";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function Protected({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      const currentUrl = `${window.location.origin}${basePath}${location}${window.location.search}`;
      const target =
        location && location !== "/"
          ? `/sign-in?redirect_url=${encodeURIComponent(currentUrl)}`
          : "/sign-in";
      setLocation(target, { replace: true });
    }
  }, [isLoaded, isSignedIn, location, setLocation]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f3] text-sm font-medium text-[#5e7065]">
        Loading workspace...
      </div>
    );
  }

  if (!isSignedIn) {
    return null;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/">{() => <Protected><FormPage /></Protected>}</Route>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/create">{() => <Protected><FormPage /></Protected>}</Route>
      <Route path="/preview">{() => <Protected><PreviewPage /></Protected>}</Route>
      <Route path="/invoices">{() => <Protected><InvoicesPage /></Protected>}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <InvoiceProvider>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </InvoiceProvider>
        </AuthProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
