'use client';

import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, X, Printer } from 'lucide-react';

type DraftItem = { id: number; name: string; qty: string; unitCode: string; rate: string };
export type ManualReceipt = {
  isManual: true;
  invoiceNo: string;
  receiptDate: string;
  customerName: string | null;
  paymentType: 'CASH' | 'INSTALLMENT';
  items: { productId: string; name: string; qty: number; unitCode: string; unitPrice: number; totalPrice: number }[];
  subtotal: number;
  discountAmount: number;
  netTotal: number;
  advancePaid: number;
  remainingAmount: number;
};
const blank = (id: number): DraftItem => ({ id, name: '', qty: '1', unitCode: 'st', rate: '' });
const money = (n: number) => Number(n.toFixed(2));
const fmt = (n: number) => n.toLocaleString('en-PK', { maximumFractionDigits: 2 });
const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200';
const label = 'block text-xs font-semibold text-slate-600 mb-1';

export default function ManualReceiptModal({ onClose, onGenerate }: {
  onClose: () => void;
  onGenerate: (receipt: ManualReceipt) => void;
}) {
  const [items, setItems] = useState<DraftItem[]>([blank(1)]);
  const [nextId, setNextId] = useState(2);
  const [customer, setCustomer] = useState('');
  const [discount, setDiscount] = useState('');
  const [payment, setPayment] = useState<'CASH' | 'INSTALLMENT'>('CASH');
  const [advance, setAdvance] = useState('');
  const [error, setError] = useState('');
  const change = (id: number, key: 'name' | 'qty' | 'unitCode' | 'rate', value: string) => {
    setItems(old => old.map(item => item.id === id ? { ...item, [key]: value } : item));
    setError('');
  };
  const lineTotal = (item: DraftItem) => money((Number(item.qty) || 0) * (Number(item.rate) || 0));
  const subtotal = money(items.reduce((sum, item) => sum + lineTotal(item), 0));
  const net = money(Math.max(0, subtotal - (Number(discount) || 0)));
  const due = payment === 'INSTALLMENT' ? money(Math.max(0, net - (Number(advance) || 0))) : 0;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (items.some(i => !i.name.trim() || !i.unitCode.trim() || !i.qty.trim() || !i.rate.trim() || !Number.isFinite(Number(i.qty)) || Number(i.qty) <= 0 || !Number.isFinite(Number(i.rate)) || Number(i.rate) < 0 || !Number.isFinite(lineTotal(i)))) {
      setError('Enter a product name, valid quantity and price for every item.'); return;
    }
    const d = Number(discount || 0);
    const a = Number(advance || 0);
    if (!Number.isFinite(subtotal) || !Number.isFinite(d) || d < 0 || d > subtotal) {
      setError('Discount must be between zero and subtotal.'); return;
    }
    if (payment === 'INSTALLMENT' && (!customer.trim() || !Number.isFinite(a) || a < 0 || a > net)) {
      setError('Enter customer name and an advance between zero and net total.'); return;
    }
    const now = new Date();
    // A leading letter separates print-only references from numeric sales and T-series tests.
    const random = crypto.getRandomValues(new Uint32Array(2));
    const ref = `INV-${'ABCDEF'[random[0] % 6]}${random[1].toString(36).toUpperCase().padStart(5, '0').slice(-5)}`;
    onGenerate({
      isManual: true, invoiceNo: ref, receiptDate: now.toISOString(),
      customerName: customer.trim() || null, paymentType: payment,
      items: items.map(i => ({ productId: `manual-${i.id}`, name: i.name.trim(), qty: Number(i.qty), unitCode: i.unitCode.trim(), unitPrice: Number(i.rate), totalPrice: lineTotal(i) })),
      subtotal, discountAmount: money(d), netTotal: net,
      advancePaid: payment === 'INSTALLMENT' ? money(a) : 0,
      remainingAmount: due,
    });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="manual-receipt-title" className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div><h2 id="manual-receipt-title" className="text-xl font-bold text-slate-800">Manual Receipt</h2><p className="text-xs text-slate-500">Billing without inventory</p></div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20}/></button>
        </div>
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Print only — not saved to sales, stock, customer accounts or reports. Keep a separate business record. Closing the receipt removes the temporary details.</p>
        <form onSubmit={submit} className="space-y-4">
          <label className={label}>Customer name {payment === 'CASH' ? '(optional)' : '(required)'}<input className={field} value={customer} onChange={e => setCustomer(e.target.value)} required={payment === 'INSTALLMENT'} maxLength={120} placeholder="Walk-in Customer" /></label>
          <div className="space-y-3">
            {items.map((item, index) => <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between"><span className="text-sm font-bold text-slate-700">Product {index + 1}</span><button type="button" aria-label={`Remove product ${index + 1}`} disabled={items.length === 1} onClick={() => setItems(old => old.filter(i => i.id !== item.id))} className="text-rose-600 disabled:opacity-30"><Trash2 size={16}/></button></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <label className={`${label} col-span-2`}>Product name<input className={field} required maxLength={150} value={item.name} onChange={e => change(item.id,'name',e.target.value)} placeholder="Cotton Suit" /></label>
                <label className={label}>Quantity<input className={field} type="number" min="0.001" step="any" required value={item.qty} onChange={e => change(item.id,'qty',e.target.value)} /></label>
                <label className={label}>Unit<select className={field} value={item.unitCode} onChange={e => change(item.id,'unitCode',e.target.value)}><option value="st">Suit</option><option value="m">Meter</option><option value="pc">Piece</option><option value="yd">Yard</option><option value="ft">Feet</option><option value="roll">Roll</option></select></label>
                <label className={label}>Rate (Rs.)<input className={field} type="number" min="0" step="0.01" required value={item.rate} onChange={e => change(item.id,'rate',e.target.value)} placeholder="0" /></label>
              </div>
              <p className="text-right text-sm font-semibold text-slate-700">Amount: Rs. {fmt(lineTotal(item))}</p>
            </div>)}
          </div>
          <button type="button" onClick={() => { setItems(old => [...old, blank(nextId)]); setNextId(n => n + 1); }} className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 py-2 text-sm font-semibold text-indigo-600"><Plus size={16}/> Add Another Product</button>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Discount (Rs.)<input className={field} type="number" min="0" max={subtotal} step="0.01" value={discount} onChange={e => setDiscount(e.target.value)} placeholder="0" /></label>
            <label className={label}>Payment method<select className={field} value={payment} onChange={e => {setPayment(e.target.value === 'INSTALLMENT' ? 'INSTALLMENT' : 'CASH'); setAdvance('');}}><option value="CASH">Full Cash</option><option value="INSTALLMENT">Manual Udhaar (not tracked)</option></select></label>
          </div>
          {payment === 'INSTALLMENT' && <label className={label}>Advance received (Rs.)<input className={field} type="number" min="0" max={net} step="0.01" value={advance} onChange={e => setAdvance(e.target.value)} placeholder="0" /></label>}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><strong>Rs. {fmt(subtotal)}</strong></div><div className="flex justify-between border-t pt-2 text-lg font-bold text-emerald-700"><span>Net Total</span><span>Rs. {fmt(net)}</span></div>{payment === 'INSTALLMENT' && <div className="flex justify-between text-amber-700 font-semibold"><span>Manual balance due</span><span>Rs. {fmt(due)}</span></div>}</div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-2"><button type="button" onClick={onClose} className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700">Cancel</button><button type="submit" className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700"><Printer size={17}/> Generate Receipt</button></div>
        </form>
      </section>
    </div>, document.body
  );
}
