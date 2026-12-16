import { useEffect, useRef, type ReactNode } from "react";
import { ClerkProvider, RedirectToSignIn, Show, SignIn, SignUp, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, Router as WouterRouter, useLocation } from "wouter";
import NotFound from "@/pages/not-found";
import FormPage from "@/pages/form";
import PreviewPage from "@/pages/preview";
import InvoicesPage from "@/pages/invoices";
import { InvoiceProvider } from "@/lib/invoice-context";

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
function stripBase(path: string) { return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path; }

function CacheInvalidator() {
  const { addListener } = useClerk(); const client = useQueryClient(); const prev = useRef<string | null | undefined>(undefined);
  useEffect(() => addListener(({ user }) => { const id = user?.id ?? null; if (prev.current !== undefined && prev.current !== id) client.clear(); prev.current = id; }), [addListener, client]);
  return null;
}
function SignInPage() { return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f3] px-4"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={`${basePath}/create`} /></div>; }
function SignUpPage() { return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f3] px-4"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={`${basePath}/create`} /></div>; }
function Protected({ children }: { children: ReactNode }) { return <Show when="signed-in" fallback={<RedirectToSignIn />}><>{children}</></Show>; }
const appearance = {
  theme: shadcn, cssLayerName: "clerk",
  options: { logoPlacement: "inside" as const, logoLinkUrl: basePath || "/", logoImageUrl: `${window.location.origin}${basePath}/qaswa-logo.png` },
  variables: { colorPrimary: "#165c43", colorPrimaryForeground: "#ffffff", colorForeground: "#173b2d", colorMutedForeground: "#5e7065", colorDanger: "#a34a3b", colorBackground: "#fbfdfb", colorInput: "#f5faf5", colorInputForeground: "#173b2d", colorNeutral: "#cfddd1", fontFamily: "Nunito Sans, sans-serif", borderRadius: "0.7rem" },
  elements: { rootBox: "w-full flex justify-center", cardBox: "bg-[#fbfdfb] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl", card: "!shadow-none !border-0 !bg-transparent", footer: "!shadow-none !border-0 !bg-transparent", headerTitle: "text-[#173b2d]", headerSubtitle: "text-[#5e7065]", formFieldLabel: "text-[#173b2d] font-semibold", footerActionLink: "text-[#165c43] font-bold", footerActionText: "text-[#5e7065]", dividerText: "text-[#5e7065]", logoBox: "h-14", formButtonPrimary: "bg-[#165c43] hover:bg-[#0f4c37] !text-white font-semibold", formFieldInput: "bg-[#f5faf5] border-[#cfddd1] text-[#173b2d]", socialButtonsBlockButton: "border-[#cfddd1] bg-white hover:bg-[#f2f7f2] !text-[#173b2d]", socialButtonsBlockButtonText: "!text-[#173b2d] font-semibold", main: "bg-transparent" },
};

function Router() {
  return <Switch>
    <Route path="/">{() => <Protected><FormPage /></Protected>}</Route>
    <Route path="/sign-in/*?" component={SignInPage} />
    <Route path="/sign-up/*?" component={SignUpPage} />
    <Route path="/create">{() => <Protected><FormPage /></Protected>}</Route>
    <Route path="/preview">{() => <Protected><PreviewPage /></Protected>}</Route>
    <Route path="/invoices">{() => <Protected><InvoicesPage /></Protected>}</Route>
    <Route component={NotFound} />
  </Switch>;
}
function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={appearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} localization={{ signIn: { start: { title: "Welcome back", subtitle: "Your invoice desk is ready." } }, signUp: { start: { title: "Create your workspace", subtitle: "Keep every shipment record close." } } }} routerPush={to => setLocation(stripBase(to))} routerReplace={to => setLocation(stripBase(to), { replace: true })}><QueryClientProvider client={queryClient}><CacheInvalidator /><InvoiceProvider><TooltipProvider><Router /><Toaster /></TooltipProvider></InvoiceProvider></QueryClientProvider></ClerkProvider>;
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}
export default App;