import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import NotFound from '@/pages/not-found';
import FormPage from '@/pages/form';
import PreviewPage from '@/pages/preview';
import { InvoiceProvider } from '@/lib/invoice-context';
import { AppShell } from '@/components/app-shell';
import { DashboardPage, EmptyPage, InvoicesPage, SettingsPage, ZatcaPage } from '@/pages/workspace';
import { CustomersPage, ProductsPage } from '@/pages/catalog';
import { Users, Package, Receipt, BarChart3 } from 'lucide-react';
import { Redirect, useLocation } from 'wouter';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const appearance = { theme: shadcn, cssLayerName: 'clerk', options: { logoPlacement: 'inside' as const, logoLinkUrl: basePath || '/', logoImageUrl: `${window.location.origin}${basePath}/logo.svg` }, variables: { colorPrimary: '#11633f', colorForeground: '#173b2b', colorMutedForeground: '#587064', colorBackground: '#fffdf8', colorInput: '#f3f7f3', colorInputForeground: '#173b2b', colorDanger: '#b42318', colorNeutral: '#d6e2da', fontFamily: 'DM Sans', borderRadius: '0.75rem' }, elements: { cardBox: 'bg-[#fffdf8] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl', card: '!shadow-none !border-0 !bg-transparent', footer: '!shadow-none !border-0 !bg-transparent', headerTitle: 'text-[#173b2b]', headerSubtitle: 'text-[#587064]', formFieldLabel: 'text-[#173b2b]', formFieldInput: 'text-[#173b2b]', footerActionLink: 'text-[#11633f]', footerActionText: 'text-[#587064]', socialButtonsBlockButtonText: 'text-[#173b2b]', dividerText: 'text-[#587064]', formButtonPrimary: 'bg-[#11633f] hover:bg-[#0d5133]' } };

function AuthBoundary({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return <div className="min-h-[100dvh] bg-background p-8"><div className="mx-auto max-w-5xl animate-pulse space-y-4"><div className="h-10 w-48 rounded bg-muted"/><div className="h-64 rounded-2xl bg-muted"/></div></div>;
  return isSignedIn ? <>{children}</> : <Redirect to="/sign-in" />;
}
function Home() { const { isSignedIn } = useUser(); return isSignedIn ? <Redirect to="/dashboard" /> : <main className="min-h-[100dvh] bg-[#f3f7f1] px-6 py-10 text-[#173b2b]"><div className="mx-auto flex min-h-[80dvh] max-w-6xl flex-col justify-center lg:flex-row lg:items-center lg:gap-20"><div className="max-w-xl"><img src={`${basePath}/logo.svg`} className="mb-8 h-16 w-16" alt="Qafila Al Qaswa"/><p className="mb-4 text-xs font-bold uppercase tracking-[.25em] text-[#b08439]">Qafila Al Qaswa</p><h1 className="text-5xl font-semibold tracking-tight sm:text-7xl">Invoices with a clear point of view.</h1><p className="mt-6 max-w-lg text-lg leading-8 text-[#587064]">A focused workspace for Saudi transport operations, customer-ready invoices, and authoritative company identity.</p><a href={`${basePath}/sign-in`} className="mt-9 inline-flex rounded-xl bg-[#11633f] px-6 py-3.5 font-semibold text-white shadow-lg shadow-[#11633f]/20">Sign in to workspace</a></div><div className="mt-12 rounded-[2rem] border border-[#d6e2da] bg-white p-8 shadow-2xl shadow-[#173b2b]/10 lg:mt-0 lg:w-[420px]"><p className="text-sm font-semibold text-[#11633f]">Built for the work between pickup and payment.</p><div className="mt-8 space-y-5">{['Backend-controlled company settings','Bilingual, PDF-ready invoices','A calm register for daily operations'].map((x,i)=><div className="flex items-center gap-4 border-t border-[#e5eee7] pt-5" key={x}><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8f1ea] text-sm font-bold text-[#11633f]">0{i+1}</span><span className="text-sm font-medium">{x}</span></div>)}</div></div></div></main>; }
function SignInPage() { return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f1] px-4"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`}/></div>; }
function SignUpPage() { return <div className="flex min-h-[100dvh] items-center justify-center bg-[#f3f7f1] px-4"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`}/></div>; }
function CacheInvalidator() { const { addListener } = useClerk(); const prev = React.useRef<string | null | undefined>(undefined); React.useEffect(() => addListener(({user}) => { const id = user?.id ?? null; if (prev.current !== undefined && prev.current !== id) queryClient.clear(); prev.current = id; }), [addListener]); return null; }

function Router() {
  return (
    <Switch>
      <Route path="/invoices/preview" component={PreviewPage} />
      <Route path="/preview"><Redirect to="/invoices/preview" /></Route>
      <Route path="/invoices/new" component={FormPage} />
      <Route path="/dashboard"><AppShell><DashboardPage /></AppShell></Route>
      <Route path="/invoices">
        <AppShell><InvoicesPage /></AppShell>
      </Route>
      <Route path="/customers">
        <AppShell><CustomersPage /></AppShell>
      </Route>
      <Route path="/products">
        <AppShell><ProductsPage /></AppShell>
      </Route>
      <Route path="/credit-notes">
        <AppShell><EmptyPage title="Credit notes" description="Credit note records will be available after finalized invoices exist." icon={Receipt} /></AppShell>
      </Route>
      <Route path="/debit-notes">
        <AppShell><EmptyPage title="Debit notes" description="Debit note records will be available after finalized invoices exist." icon={Receipt} /></AppShell>
      </Route>
      <Route path="/reports">
        <AppShell><EmptyPage title="Reports" description="Financial and ZATCA reports will appear when real finalized records are available." icon={BarChart3} /></AppShell>
      </Route>
      <Route path="/zatca">
        <AppShell><ZatcaPage /></AppShell>
      </Route>
      <Route path="/company-settings">
        <AppShell><SettingsPage kind="company" /></AppShell>
      </Route>
      <Route path="/users">
        <AppShell><EmptyPage title="Users & permissions" description="Invite team members and manage workspace access when user accounts are connected." icon={Users} /></AppShell>
      </Route>
      <Route path="/system-settings">
        <AppShell><SettingsPage kind="system" /></AppShell>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return <WouterRouter base={basePath}><ClerkProviderWithRoutes /></WouterRouter>;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  const stripBase = (path: string) => basePath && path.startsWith(basePath) ? path.slice(basePath.length) || "/" : path;
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={appearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} routerPush={(to) => setLocation(stripBase(to))} routerReplace={(to) => setLocation(stripBase(to), { replace: true })}>
    <QueryClientProvider client={queryClient}><CacheInvalidator/><TooltipProvider><Switch><Route path="/" component={Home}/><Route path="/sign-in/*?" component={SignInPage}/><Route path="/sign-up/*?" component={SignUpPage}/><Route><AuthBoundary><InvoiceProvider><Router/></InvoiceProvider></AuthBoundary></Route></Switch><Toaster/></TooltipProvider></QueryClientProvider>
  </ClerkProvider>;
}

export default App;
