import { Link, useLocation } from "wouter";
import { useState } from "react";
import type { ReactNode } from "react";
import { BarChart3, Building2, ChevronRight, FilePlus2, FileText, LayoutDashboard, Menu, Package, Receipt, Settings2, ShieldCheck, Users, X, Landmark } from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/products", label: "Products & Services", icon: Package },
  { href: "/credit-notes", label: "Credit Notes", icon: Receipt },
  { href: "/debit-notes", label: "Debit Notes", icon: Receipt },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/zatca", label: "ZATCA Integration", icon: ShieldCheck },
];
const admin = [
  { href: "/company-settings", label: "Company Settings", icon: Building2 },
  { href: "/users", label: "Users & Permissions", icon: Users },
  { href: "/system-settings", label: "System Settings", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const groups = [{ title: "Operations", items: nav }, { title: "Administration", items: admin }];
  return <div className="min-h-[100dvh] bg-background text-foreground">
    <aside className={`fixed inset-y-0 left-0 z-40 w-[272px] bg-primary text-primary-foreground transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Landmark size={20} /></div>
        <div><p className="font-semibold tracking-tight">QAFILAT AL-QASWA</p><p className="text-[10px] uppercase tracking-[.18em] text-primary-foreground/60">Operations workspace</p></div>
        <button aria-label="Close navigation" data-testid="button-close-navigation" className="ml-auto lg:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
      </div>
      <div className="px-4 py-5">
        <Link href="/invoices/new" onClick={() => setOpen(false)} data-testid="link-new-invoice" className="flex items-center justify-center gap-2 rounded-lg bg-secondary px-3 py-3 text-sm font-semibold text-secondary-foreground shadow-sm transition hover:brightness-105"><FilePlus2 size={17} /> New Invoice</Link>
      </div>
      <nav className="space-y-6 px-3">
        {groups.map(group => <div key={group.title}><p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-primary-foreground/45">{group.title}</p><div className="space-y-0.5">{group.items.map(item => { const Icon = item.icon; const active = location === item.href; return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} data-testid={`link-nav-${item.href.slice(1)}`} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-white/12 text-secondary" : "text-primary-foreground/72 hover:bg-white/8 hover:text-white"}`}><Icon size={17} strokeWidth={active ? 2.4 : 1.8} /><span>{item.label}</span>{active && <ChevronRight size={14} className="ml-auto" />}</Link>})}</div></div>)}
      </nav>
      <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-primary-foreground/60"><p className="font-medium text-primary-foreground/85">Saudi e-invoicing</p><p className="mt-1">Phase 2 connection is not configured.</p></div>
    </aside>
    {open && <button aria-label="Close menu overlay" data-testid="button-overlay-close" className="fixed inset-0 z-30 bg-primary/30 lg:hidden" onClick={() => setOpen(false)} />}
    <div className="lg:pl-[272px]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border/70 bg-background/90 px-4 backdrop-blur-md lg:px-8">
        <div className="flex items-center gap-3"><button aria-label="Open navigation" data-testid="button-open-navigation" className="rounded-md p-2 hover:bg-muted lg:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button><div className="hidden text-sm text-muted-foreground sm:block">Qafilat Al-Qaswa / <span className="text-foreground">{nav.concat(admin).find(x => x.href === location)?.label || "Workspace"}</span></div></div>
        <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-semibold">Finance workspace</p><p className="text-[11px] text-muted-foreground">Saudi Arabia · SAR</p></div><div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">QA</div></div>
      </header>
      <main className="workspace-grid min-h-[calc(100dvh-4rem)]"><div className="mx-auto max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</div></main>
    </div>
  </div>;
}