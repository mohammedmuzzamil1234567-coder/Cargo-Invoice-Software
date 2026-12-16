import type { ReactNode } from "react";
import { FilePlus2, FileText, LayoutDashboard, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";

export function AppShell({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { isSignedIn, username, logout } = useAuth();
  const nav = [
    { href: "/create", label: "Create invoice", arabic: "إنشاء فاتورة", icon: FilePlus2 },
    { href: "/invoices", label: "Invoices", arabic: "الفواتير", icon: FileText },
  ];

  const handleSignOut = async () => {
    await logout();
    setLocation("/sign-in", { replace: true });
  };

  return (
    <div className="min-h-[100dvh] bg-[#f3f7f3] text-[#16352b]">
      <header className="sticky top-0 z-40 border-b border-[#d9e6dc] bg-[#f8fbf8]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between px-4 lg:px-8">
          <Link href="/create" className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#165c43] text-[#e4bd68] shadow-sm"><LayoutDashboard size={17} /></div>
            <div><div className="text-[13px] font-black tracking-[.08em] text-[#165c43]">QAFILAT AL-QASWA</div><div className="text-[10px] text-[#74877c]" dir="rtl">شركة قافلة القصواء</div></div>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map(({ href, label, arabic, icon: Icon }) => <Link key={href} href={href} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${location === href ? "bg-[#e2efe5] text-[#165c43]" : "text-[#667a70] hover:bg-[#eef5ef]"}`}><Icon size={16} />{label}<span className="font-arabic text-xs text-[#9aa99f]">{arabic}</span></Link>)}
          </nav>
          <div className="flex items-center gap-3">
            {isSignedIn && (
              <>
                <div className="hidden text-right sm:block">
                  <div className="text-xs font-semibold">{username || "Owner"}</div>
                  <div className="text-[10px] text-[#829188]">Workspace owner</div>
                </div>
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-lg border border-[#d9e6dc] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#50675b] hover:bg-[#eef5ef] hover:text-[#165c43]"
                  onClick={handleSignOut}
                  title="Sign out"
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </>
            )}
          </div>
        </div>
        <nav className="flex border-t border-[#edf2ed] px-4 py-1 md:hidden">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={`flex flex-1 items-center justify-center gap-2 py-2 text-xs font-semibold ${location === href ? "text-[#165c43]" : "text-[#829188]"}`}><Icon size={15} />{label}</Link>)}</nav>
      </header>
      {children}
    </div>
  );
}
