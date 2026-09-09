import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import NotFound from '@/pages/not-found';
import FormPage from '@/pages/form';
import PreviewPage from '@/pages/preview';
import { InvoiceProvider } from '@/lib/invoice-context';
import { AppShell } from '@/components/app-shell';
import { DashboardPage, EmptyPage, InvoicesPage, SettingsPage, ZatcaPage } from '@/pages/workspace';
import { Users, Package, Receipt, BarChart3 } from 'lucide-react';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/preview" component={PreviewPage} />
      <Route path="/invoices/new" component={FormPage} />
      <Route path="/dashboard">
        <AppShell><DashboardPage /></AppShell>
      </Route>
      <Route path="/invoices">
        <AppShell><InvoicesPage /></AppShell>
      </Route>
      <Route path="/customers">
        <AppShell><EmptyPage title="Customers" description="Manage your transport customers and billing contacts." icon={Users} action="Create invoice" /></AppShell>
      </Route>
      <Route path="/products">
        <AppShell><EmptyPage title="Products & services" description="Maintain your reusable cargo and transport service catalogue." icon={Package} action="Create invoice" /></AppShell>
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
      <Route path="/">
        <AppShell><DashboardPage /></AppShell>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <InvoiceProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </InvoiceProvider>
    </QueryClientProvider>
  );
}

export default App;
