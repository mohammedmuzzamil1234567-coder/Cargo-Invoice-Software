import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  CircleHelp,
  FileDown,
  FileText,
  LayoutTemplate,
  Package,
  Plus,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";

type Item = { name: string; detail: string; qty: number; price: number };

const initialItems: Item[] = [
  { name: "Cross-border cargo handling", detail: "معالجة الشحنات العابرة للحدود", qty: 1, price: 850 },
  { name: "Standard road freight", detail: "النقل البري القياسي", qty: 2, price: 425 },
];

const steps = [
  { label: "Parties", hint: "Who is sending & receiving", icon: UserRound },
  { label: "Shipment", hint: "What is moving", icon: Package },
  { label: "Review", hint: "Check & deliver", icon: FileText },
];

export function InvoiceFlow() {
  const [step, setStep] = useState(0);
  const [items, setItems] = useState(initialItems);
  const [sent, setSent] = useState(false);
  const [vat, setVat] = useState(true);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.qty * item.price, 0),
    [items],
  );
  const tax = vat ? subtotal * 0.15 : 0;
  const total = subtotal + tax;

  const advance = () => setStep((current) => Math.min(2, current + 1));
  const back = () => setStep((current) => Math.max(0, current - 1));
  const addItem = () =>
    setItems((current) => [
      ...current,
      { name: "New shipment item", detail: "وصف العنصر", qty: 1, price: 0 },
    ]);

  return (
    <main
      className="min-h-screen overflow-hidden text-[#27352f]"
      style={{
        fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
        background:
          "radial-gradient(circle at 12% 0%, rgba(219,237,225,.9), transparent 28%), #f4f7f3",
      }}
    >
      <header className="flex h-[76px] items-center justify-between border-b border-[#dbe5dc] bg-[#f8fbf8]/90 px-5 backdrop-blur-xl md:px-10">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[13px] bg-[#145b42] text-[#d9ef8b] shadow-[0_6px_16px_rgba(20,91,66,.18)]">
            <span className="text-lg font-black">ق</span>
          </div>
          <div>
            <p className="text-[13px] font-extrabold tracking-[-.02em] text-[#174632]">
              Qafilat Al-Qaswa
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[.16em] text-[#819289]">
              Invoice studio
            </p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-[#dbe5dc] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#6d7c73] md:flex">
          <span className="h-2 w-2 rounded-full bg-[#a9c94a]" />
          Autosaved just now
        </div>
        <button className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#718077] transition hover:bg-[#eaf1ea]">
          <CircleHelp size={16} /> Help
        </button>
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-76px)] max-w-[1480px] grid-cols-1 lg:grid-cols-[minmax(520px,1fr)_460px]">
        <section className="px-5 py-8 md:px-10 lg:px-14 lg:py-12">
          <div className="mb-10 max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-black uppercase tracking-[.18em] text-[#7d9185]">
              <Sparkles size={14} className="text-[#a3c340]" /> New invoice
            </div>
            <h1 className="text-4xl font-black leading-[1.03] tracking-[-.055em] text-[#183d2f] md:text-6xl">
              Build it once.
              <br />
              <span className="text-[#89a934]">Send it right.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-[#718077]">
              A guided workflow for clean, compliant shipping invoices — with a
              live document that keeps pace as you type.
            </p>
          </div>

          <nav className="mb-10 flex max-w-3xl items-start">
            {steps.map((item, index) => {
              const Icon = item.icon;
              const active = index === step;
              const complete = index < step;
              return (
                <button
                  key={item.label}
                  onClick={() => setStep(index)}
                  className="group flex flex-1 items-start gap-2 text-left"
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-xs transition ${
                      active
                        ? "border-[#145b42] bg-[#145b42] text-[#e1f29c] shadow-[0_5px_14px_rgba(20,91,66,.18)]"
                        : complete
                          ? "border-[#a8c44c] bg-[#eaf2c8] text-[#55711f]"
                          : "border-[#ccd9cf] bg-[#f8fbf8] text-[#94a39a]"
                    }`}
                  >
                    {complete ? <Check size={15} /> : <Icon size={15} />}
                  </span>
                  <span className="hidden min-w-0 pt-0.5 sm:block">
                    <span className={`block text-xs font-extrabold ${active ? "text-[#174632]" : "text-[#78887e]"}`}>
                      {item.label}
                    </span>
                    <span className="mt-1 block truncate text-[10px] text-[#98a69e]">{item.hint}</span>
                  </span>
                  {index < steps.length - 1 && (
                    <span className={`mx-2 mt-4 h-px flex-1 ${index < step ? "bg-[#b4cc61]" : "bg-[#dbe5dc]"}`} />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="max-w-3xl">
            {step === 0 && (
              <div className="animate-[fade_.35s_ease-out]">
                <div className="mb-5 flex items-end justify-between">
                  <div><h2 className="text-xl font-extrabold tracking-[-.03em]">The people involved</h2><p className="mt-1 text-xs text-[#84928a]">Start with the route. We’ll handle the paperwork.</p></div>
                  <span className="rounded-full bg-[#e7f0e7] px-3 py-1 text-[10px] font-bold text-[#52705e]">1 of 3</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <PartyCard title="Sender" arabic="بيانات المرسل" tone="gold" name="Al Noor Trading Co." sub="Riyadh, Saudi Arabia" />
                  <PartyCard title="Receiver" arabic="بيانات المستلم" tone="green" name="Mina Retail Group" sub="Dubai, United Arab Emirates" />
                </div>
                <button onClick={advance} className="mt-7 flex items-center gap-2 rounded-xl bg-[#145b42] px-5 py-3 text-xs font-extrabold text-white shadow-[0_8px_20px_rgba(20,91,66,.18)] transition hover:-translate-y-0.5">
                  Continue to shipment <ArrowRight size={15} />
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="animate-[fade_.35s_ease-out]">
                <div className="mb-5 flex items-end justify-between">
                  <div><h2 className="text-xl font-extrabold tracking-[-.03em]">What’s moving?</h2><p className="mt-1 text-xs text-[#84928a]">Add each service or cargo line. Prices are in SAR.</p></div>
                  <button onClick={addItem} className="flex items-center gap-1 rounded-lg border border-[#bed0c2] bg-white px-3 py-2 text-[11px] font-bold text-[#30634e]"><Plus size={14} /> Add line</button>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#dbe5dc] bg-white shadow-[0_12px_28px_rgba(50,88,63,.06)]">
                  <div className="grid grid-cols-[1fr_60px_100px_100px_28px] gap-3 border-b border-[#edf1ed] bg-[#f8fbf8] px-4 py-3 text-[9px] font-black uppercase tracking-[.1em] text-[#8a9a90]"><span>Description</span><span>Qty</span><span>Price</span><span className="text-right">Total</span><span /></div>
                  {items.map((item, index) => (
                    <div className="grid grid-cols-[1fr_60px_100px_100px_28px] items-center gap-3 border-b border-[#edf1ed] px-4 py-4 last:border-0" key={`${item.name}-${index}`}>
                      <div><p className="text-xs font-extrabold text-[#294638]">{item.name}</p><p className="mt-1 text-[10px] text-[#9aa79f]" dir="rtl">{item.detail}</p></div>
                      <input aria-label="Quantity" className="w-12 rounded-lg border border-[#dce6dd] bg-[#fbfdfb] px-2 py-2 text-xs font-bold outline-none focus:border-[#8eb04a]" defaultValue={item.qty} />
                      <div className="flex items-center gap-1 rounded-lg border border-[#dce6dd] bg-[#fbfdfb] px-2 py-2 text-xs"><span className="text-[#adb9b0]">SAR</span><input aria-label="Unit price" className="w-14 bg-transparent font-bold outline-none" defaultValue={item.price} /></div>
                      <p className="text-right font-mono text-xs font-bold text-[#30634e]">{(item.qty * item.price).toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
                      <button onClick={() => setItems((current) => current.filter((_, i) => i !== index))} className="text-[#a7b3ab] transition hover:text-[#ba685e]" aria-label="Delete line"><Trash2 size={14} /></button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-[#f8fbf8] px-4 py-4"><span className="text-xs font-bold text-[#75867c]">VAT registration <span className="ml-1 font-normal text-[#9ba8a0]">15%</span></span><button onClick={() => setVat(!vat)} className={`h-5 w-9 rounded-full p-0.5 transition ${vat ? "bg-[#145b42]" : "bg-[#ced9d0]"}`}><span className={`block h-4 w-4 rounded-full bg-white transition ${vat ? "translate-x-4" : ""}`} /></button></div>
                </div>
                <div className="mt-7 flex gap-3"><button onClick={back} className="rounded-xl border border-[#d2ded4] px-4 py-3 text-xs font-bold text-[#718077]"><ChevronLeft size={15} /></button><button onClick={advance} className="flex items-center gap-2 rounded-xl bg-[#145b42] px-5 py-3 text-xs font-extrabold text-white">Review invoice <ArrowRight size={15} /></button></div>
              </div>
            )}

            {step === 2 && (
              <div className="animate-[fade_.35s_ease-out]">
                <div className="mb-5"><h2 className="text-xl font-extrabold tracking-[-.03em]">Ready for takeoff</h2><p className="mt-1 text-xs text-[#84928a]">Review the essentials, then choose how to deliver.</p></div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[["Invoice no.", "INV-2024-0847"], ["Payment", "Bank transfer"], ["VAT status", vat ? "Registered · 15%" : "Not registered"]].map(([label, value]) => <div className="rounded-2xl border border-[#dbe5dc] bg-white p-4" key={label}><p className="text-[10px] font-bold uppercase tracking-[.1em] text-[#93a199]">{label}</p><p className="mt-2 text-xs font-extrabold text-[#294638]">{value}</p></div>)}
                </div>
                <div className="mt-6 flex flex-wrap gap-3"><button onClick={back} className="rounded-xl border border-[#d2ded4] px-4 py-3 text-xs font-bold text-[#718077]"><ChevronLeft size={15} /></button><button onClick={() => setSent(true)} className="flex items-center gap-2 rounded-xl bg-[#145b42] px-5 py-3 text-xs font-extrabold text-white">{sent ? <Check size={15} /> : <Send size={15} />} {sent ? "Invoice sent" : "Send invoice"}</button><button className="flex items-center gap-2 rounded-xl border border-[#bed0c2] bg-white px-5 py-3 text-xs font-extrabold text-[#30634e]"><FileDown size={15} /> Download PDF</button></div>
              </div>
            )}
          </div>
        </section>

        <aside className="border-l border-[#dbe5dc] bg-[#eaf1ea] px-5 py-8 md:px-10 lg:py-12">
          <div className="mb-5 flex items-center justify-between">
            <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-[#84978a]">Live document</p><p className="mt-1 text-xs text-[#829188]">Updates as you work</p></div>
            <button className="rounded-lg border border-[#cad9cc] bg-[#f8fbf8] p-2 text-[#6e8175]"><LayoutTemplate size={16} /></button>
          </div>
          <div className="mx-auto max-w-[390px] rotate-[.25deg] rounded-[4px] bg-white p-6 shadow-[0_18px_45px_rgba(33,66,44,.14)] md:p-8">
            <div className="flex items-start justify-between border-b-2 border-[#145b42] pb-5">
              <div><div className="mb-2 grid h-11 w-11 place-items-center rounded-xl border-2 border-[#145b42] text-xl font-black text-[#145b42]">ق</div><p className="text-[9px] font-black uppercase leading-3 text-[#145b42]">QAFILAT<br />AL-QASWA</p></div>
              <div className="text-right"><p className="text-2xl font-black tracking-[.08em] text-[#145b42]">INVOICE</p><p className="text-[10px] font-bold text-[#91a099]" dir="rtl">فاتورة</p><p className="mt-2 font-mono text-[9px] text-[#65766b]">INV-2024-0847</p></div>
            </div>
            <div className="mt-5 flex justify-between text-[9px]"><div><p className="font-black text-[#6f8276]">FROM</p><p className="mt-1 font-bold text-[#284638]">Al Noor Trading Co.</p><p className="text-[#8d9a91]">Riyadh, KSA</p></div><div className="text-right"><p className="font-black text-[#6f8276]">TO</p><p className="mt-1 font-bold text-[#284638]">Mina Retail Group</p><p className="text-[#8d9a91]">Dubai, UAE</p></div></div>
            <div className="mt-6 overflow-hidden rounded border border-[#e0e8e1]"><div className="grid grid-cols-[1fr_35px_70px] bg-[#145b42] px-2 py-2 text-[8px] font-bold text-white"><span>DESCRIPTION</span><span>QTY</span><span className="text-right">AMOUNT</span></div>{items.map((item, i) => <div className="grid grid-cols-[1fr_35px_70px] border-b border-[#edf1ed] px-2 py-2 text-[8px] last:border-0" key={`preview-${i}`}><span className="font-semibold text-[#52665a]">{item.name}</span><span className="text-[#7b8b81]">{item.qty}</span><span className="text-right font-mono font-bold text-[#52665a]">{(item.qty * item.price).toFixed(2)}</span></div>)}</div>
            <div className="ml-auto mt-5 w-44 space-y-2 text-[9px]"><div className="flex justify-between text-[#89968e]"><span>Subtotal</span><span>{subtotal.toFixed(2)}</span></div>{vat && <div className="flex justify-between text-[#89968e]"><span>VAT (15%)</span><span>{tax.toFixed(2)}</span></div>}<div className="flex justify-between border-t border-[#dfe8e0] pt-2 font-black text-[#145b42]"><span>TOTAL SAR</span><span>{total.toFixed(2)}</span></div></div>
            <div className="mt-12 flex items-end justify-between border-t border-[#e4ebe5] pt-3"><div><p className="text-[8px] font-bold text-[#98a59d]">THANK YOU FOR YOUR BUSINESS</p><p className="mt-1 text-[8px] text-[#a4afa8]" dir="rtl">شكراً لتعاملكم معنا</p></div><div className="grid h-12 w-12 grid-cols-4 gap-0.5 opacity-70">{Array.from({ length: 16 }).map((_, i) => <span className={`${(i * 7) % 5 < 2 ? "bg-[#145b42]" : "bg-[#dbe7dc]"}`} key={i} />)}</div></div>
          </div>
          <div className="mx-auto mt-6 flex max-w-[390px] items-center gap-2 rounded-xl border border-[#d2e0d4] bg-[#f5faf5] px-3 py-2.5 text-[10px] text-[#6d8073]"><ShieldCheck size={14} className="text-[#6f9827]" /> ZATCA-ready format · bilingual output</div>
        </aside>
      </div>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&display=swap'); @keyframes fade { from { opacity:0; transform:translateY(5px) } to { opacity:1; transform:translateY(0) } }`}</style>
    </main>
  );
}

function PartyCard({ title, arabic, tone, name, sub }: { title: string; arabic: string; tone: "gold" | "green"; name: string; sub: string }) {
  return <div className="rounded-2xl border border-[#dbe5dc] bg-white p-5 shadow-[0_10px_22px_rgba(50,88,63,.05)]"><div className="mb-5 flex items-center justify-between"><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone === "gold" ? "bg-[#f7f0d6] text-[#a88c3d]" : "bg-[#e0efdf] text-[#37734e]"}`}><UserRound size={16} /></span><span className="text-[11px] font-bold text-[#829188]" dir="rtl">{arabic}</span></div><p className="text-[10px] font-black uppercase tracking-[.14em] text-[#91a098]">{title}</p><p className="mt-2 text-sm font-extrabold text-[#294638]">{name}</p><p className="mt-1 text-xs text-[#93a097]">{sub}</p><div className="mt-5 flex items-center gap-2 border-t border-[#edf1ed] pt-4 text-[10px] font-bold text-[#6e8175]"><Settings2 size={13} /> VAT details configured</div></div>;
}
