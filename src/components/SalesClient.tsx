'use client';

import ThermalReceipt from './ThermalReceipt';
import { lineUnits } from '../lib/saleUnits';
import { quote, type Request } from '../lib/returnQuote';
import { useState } from 'react';
import { processReturn } from '@/app/actions/sales';
import {
  Receipt,
  RotateCcw,
  User,
  Calendar,
  CreditCard,
  Banknote,
  ShoppingBag,
  X,
  Tag,
  Undo2,
  Printer,
  TrendingUp,
  Search,
} from 'lucide-react';

export default function SalesClient({ sales, settings }: { sales: any[]; settings?: any }) {
  const [active,setActive] = useState<{sale:any; item?:any} | null>(null)
  const [qty,setQty] = useState('')
  const [discount,setDiscount] = useState('')
  const [khata,setKhata] = useState(false)
  const [amount,setAmount] = useState('')
  const [note,setNote] = useState('')
  const [busy,setBusy] = useState(false)
  const sale = active?.sale, item = active?.item
  const open = (sale:any,item?:any) => {
    setActive({sale,item})
    setQty(String(item?.qty ?? ''))
    setDiscount('')
    setKhata(false)
    setAmount('')
    setNote('')
  }
  const request: Request = {saleId:sale?.id,itemId:item?.id,quantity:item ? Number(qty) : undefined,note}
  let base: ReturnType<typeof quote> | undefined
  let adjusted: ReturnType<typeof quote> | undefined
  let q: ReturnType<typeof quote> | undefined
  let problem = ''
  if (active) {
    try {
      base = quote(sale,request)
      if (discount !== '') request.discount = Number(discount)
      adjusted = quote(sale,request)
      if (khata && adjusted.limit && !sale.installment)
        request.khata = amount === '' ? adjusted.limit/100 : Number(amount)
      if (request.khata === 0) throw Error('Enter a positive deduction or choose cash.')
      q = quote(sale,request)
    } catch (err:any) { problem = err.message }
  }
  const money = (v:number) => 'Rs. ' + (v/100).toLocaleString('en-PK',{maximumFractionDigits:2})
  const confirmReturn = async () => {
    if (!q || busy) return
    if (q.extra > 0 && !window.confirm('This refund exceeds the remaining net bill by ' + money(q.extra) + '. Continue with a total refund of ' + money(q.refund) + '?')) return
    setBusy(true)
    try {
      const done = await processReturn(request,q,item?.qty)
      setActive(null)
      alert('Return saved. Khata reduced by ' + money(done.cut) + '. Cash to pay: ' + money(done.cash))
    } catch (err:any) { alert(err.message || 'Refresh and review the invoice.') }
    finally { setBusy(false) }
  }
  const field = 'w-full rounded-xl border border-slate-200 bg-white p-2.5 mt-1 font-mono text-slate-900'
  // Search query state
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter sales strictly by invoice number
  const filteredSales = sales.filter((sale) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return sale.invoiceNo?.toString().toLowerCase().includes(query);
  });

  const totalRevenue = sales.reduce((sum, s) => sum + s.netTotal, 0);
  const totalSales = sales.length;
  const totalItems = sales.reduce((sum, s) => sum + s.items.length, 0);

  const [receipt, setReceipt] = useState<any>(null);
  const handlePrintReceipt = (sale: any) => {
    const advancePaid = sale.installment?.payments?.[0]?.amountPaid ?? 0;
    setReceipt({
      invoiceNo: sale.invoiceNo,
      createdAt: sale.createdAt,
      customerName: sale.customer?.name,
      paymentType: sale.paymentType,
      subtotal: sale.subtotal,
      discountAmount: sale.discountAmount,
      netTotal: sale.netTotal,
      advancePaid,
      remainingAmount: sale.installment?.remainingAmount ??
        (sale.paymentType === 'INSTALLMENT' ? Math.max(0, sale.netTotal - advancePaid) : 0),
      items: sale.items.map((item: any) => ({
        ...item, name: item.product.name, units: lineUnits(item)
      })),
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 space-y-6">
      {receipt && <ThermalReceipt completedSale={receipt} settings={settings} onClose={() => setReceipt(null)} />}

      {/* Page Header */}
      <div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-lg shadow-indigo-200/50">
                <Receipt className="w-5 h-5 text-white" />
              </div>
              Sales History & Returns
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              View past sales invoices, item breakdowns, and process full or item-wise returns
            </p>
          </div>
          <div className="bg-white rounded-xl px-4 py-2.5 shadow-sm border border-slate-200/60 flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold">Total Revenue</p>
              <p className="text-lg font-bold text-emerald-600 font-mono">
                Rs. {totalRevenue.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Sales', value: totalSales, icon: Receipt, color: 'indigo' },
          { label: 'Total Items Sold', value: totalItems, icon: ShoppingBag, color: 'blue' },
          { label: 'Total Revenue', value: `Rs. ${totalRevenue.toLocaleString()}`, icon: TrendingUp, color: 'emerald' },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl p-4 shadow-sm border border-slate-200/60 hover:shadow-lg hover:border-indigo-200/50 transition-all duration-300 hover:-translate-y-0.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">{stat.label}</p>
                <p className={`text-xl font-bold text-${stat.color}-600 mt-1`}>{stat.value}</p>
              </div>
              <div className={`p-2.5 bg-${stat.color}-50 rounded-xl text-${stat.color}-600`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search Bar Component (Invoice Only) */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200/60 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Invoice No (e.g. 1001)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200/60 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all font-mono"
          />
        </div>
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-2.5 rounded-xl transition-all font-medium cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Sales Invoices List */}
      <div className="space-y-4">
        {filteredSales.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-12 text-center">
            <Receipt className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-lg font-medium text-slate-600">No invoice found matching "#{searchQuery}"</p>
            <p className="text-sm text-slate-400">Please check the invoice number and try again</p>
          </div>
        ) : (
          filteredSales.map((sale) => (
            <div key={sale.id} className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5 space-y-4 transition-all hover:shadow-md">

              {/* Invoice Header */}
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-200/60 pb-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="bg-indigo-50 text-indigo-600 border border-indigo-200 px-3 py-1 rounded-lg text-sm font-mono font-bold">
                    #{sale.invoiceNo}
                  </span>
                  <div className="text-xs text-slate-500 flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(sale.createdAt).toLocaleString('en-GB')}
                    </span>
                    <span className="flex items-center gap-1 font-medium text-slate-600">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {sale.customer ? sale.customer.name : 'Walking Customer'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Payment Type Badge */}
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold border flex items-center gap-1 ${sale.paymentType === 'CASH'
                      ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                      : sale.paymentType === 'CARD'
                        ? 'bg-blue-50 text-blue-600 border-blue-200'
                        : 'bg-amber-50 text-amber-600 border-amber-200'
                      }`}
                  >
                    {sale.paymentType === 'CASH' ? (
                      <Banknote className="w-3.5 h-3.5" />
                    ) : (
                      <CreditCard className="w-3.5 h-3.5" />
                    )}
                    {sale.paymentType}
                  </span>

                  {/* Print Receipt Button */}
                  <button
                    type="button"
                    onClick={() => handlePrintReceipt(sale)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 text-xs px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer font-medium"
                    title="Print Receipt"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>

                  {/* Full Return Button */}
                  <button
                    type="button"
                    onClick={() => open(sale)}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Full Return
                  </button>
                </div>
              </div>

              {/* Items Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sale.items.map((item: any) => {
                  const hasReturnedBefore = (item.returnedQty || 0) > 0;
                  const isFullyReturned = item.qty <= 0;

                  return (
                    <div
                      key={item.id}
                      className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60 flex justify-between items-center text-xs transition-all hover:border-indigo-200"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <p className="font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                          <ShoppingBag className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                          <span className="truncate">{item.product.name}</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="bg-white text-indigo-600 border border-indigo-200 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold">
                            Qty: {lineUnits(item).text}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            @ Rs. {item.unitPrice}
                          </span>

                          {/* Returned Badge */}
                          {hasReturnedBefore && !isFullyReturned && (
                            <span className="bg-amber-50 text-amber-600 border border-amber-200 text-[10px] px-1.5 py-0.5 rounded-full font-mono flex items-center gap-0.5">
                              <Undo2 className="w-3 h-3" /> Ret: {item.returnedQty}
                            </span>
                          )}
                          {isFullyReturned && (
                            <span className="bg-rose-50 text-rose-600 border border-rose-200 text-[10px] px-1.5 py-0.5 rounded-full font-mono flex items-center gap-0.5">
                              <Undo2 className="w-3 h-3" /> Fully Returned
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right space-y-1.5 ml-2 flex-shrink-0">
                        <span className="font-bold text-slate-800 font-mono text-sm block">
                          Rs. {item.totalPrice}
                        </span>

                        {item.qty > 0 ? (
                          <button
                            type="button"
                            onClick={() => open(sale,item)}
                            className="bg-white hover:bg-amber-50 text-amber-600 border border-amber-200 text-[10px] px-2 py-0.5 rounded transition-all cursor-pointer flex items-center gap-1 ml-auto"
                          >
                            <RotateCcw className="w-3 h-3" /> Return
                          </button>
                        ) : (
                          <span className="text-[10px] text-rose-500 italic block">Returned</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Invoice Summary */}
              <div className="flex flex-wrap justify-end items-center gap-4 pt-2 border-t border-slate-200/60 text-xs font-mono">
                <span className="text-slate-500">
                  Subtotal: <strong className="text-slate-700">Rs. {sale.subtotal}</strong>
                </span>
                {sale.discountAmount > 0 && (
                  <span className="text-rose-500 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Discount: -Rs. {sale.discountAmount}
                  </span>
                )}
                <span className="text-sm font-bold text-emerald-600">
                   {sale.paymentType === 'INSTALLMENT' ? 'Net Total' : 'Net Paid'}: Rs. {sale.netTotal.toLocaleString()}
                </span>
                {sale.paymentType === 'INSTALLMENT' && sale.installment && (
                  <>
                    <span className="font-semibold text-emerald-600">
                      Advance Paid: Rs. {(sale.installment.payments?.[0]?.amountPaid ?? 0).toLocaleString()}
                    </span>
                    <span className="font-semibold text-amber-700">
                      Balance Due: Rs. {sale.installment.remainingAmount.toLocaleString()}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-label="Return" className="max-h-[92vh] w-full max-w-md overflow-auto rounded-2xl bg-white p-5 text-sm text-slate-700 shadow-xl">
            <header className="flex items-center justify-between mb-4">
              <div><h2 className="font-bold text-xl text-slate-900">{item ? 'Return Item':'Full Return'}</h2>
                #{sale.invoiceNo} · {sale.customer?.name || 'Walk-in'} · {sale.paymentType}</div>
              <button aria-label="Close" disabled={busy} onClick={()=>setActive(null)}><X /></button>
            </header>
            <fieldset disabled={busy} className="space-y-3">
              {item && <label className="block font-semibold">{item.product.name} · Rs. {item.unitPrice} per {lineUnits(item).code}
                <span className="block font-normal">Return quantity (max {lineUnits(item).text})</span>
                <input className={field} type="number" step="any" min="0" max={item.qty} value={qty}
                  onChange={e=>{setQty(e.target.value);setDiscount('');setAmount('')}}/>
              </label>}
              <div className="bg-slate-50 rounded-xl p-3 space-y-1">
                <div className="flex justify-between">{sale.returns?.length ? "Remaining invoice discount" : "Checkout discount"} <b>Rs. {sale.discountAmount.toLocaleString()}</b></div>
                {base && <>
                  <div className="flex justify-between">Return before discount <b>{money(base.gross)}</b></div>
                </>}
              </div>
              {base && base.max > base.min && <label className="block">Discount to subtract from refund (Rs.)
                <input className={field} type="number" min={base.min/100} max={base.max/100} step="0.01"
                  value={discount} placeholder="0"
                  onChange={e=>{setDiscount(e.target.value);setAmount('')}}/>
                <span className="text-xs text-slate-500">Enter 0 to deduct nothing. Maximum {money(base.max)}. </span>
                <button className="text-indigo-600 font-semibold" onClick={()=>{setDiscount('');setAmount('')}}>No deduction</button>
                <button type="button" className="ml-3 text-indigo-600 font-semibold" onClick={()=>{setDiscount(String(base.max/100));setAmount('')}}>Use maximum</button>
              </label>}
              {adjusted && !sale.installment && adjusted.limit > 0 && <>
                <div className="flex justify-between">Current khata <b>{money(adjusted.due)}</b></div>
                <div className="flex gap-2">
                  {['Pay Cash Refund','Deduct from Khata'].map((t,i)=>
                    <button key={t} aria-pressed={khata===!!i} className={'flex-1 p-2 rounded-xl border font-semibold '+(khata===!!i?'bg-indigo-50 text-indigo-700 border-indigo-500':'border-slate-200')}
                      onClick={()=>{setKhata(!!i);setAmount('')}}>{t}</button>)}
                </div>
                {khata && <label className="block">Khata deduction (max {money(adjusted.limit)})
                  <input className={field} type="number" step="0.01" min="0.01" max={adjusted.limit/100}
                    value={amount} placeholder={String(adjusted.limit/100)} onChange={e=>setAmount(e.target.value)}/>
                </label>}
              </>}
              {sale.installment && <p>This bill’s unpaid balance is reduced first. Any excess is payable in cash.</p>}
              {(sale.installment || (khata && adjusted?.limit)) ? <input className={field} aria-label="Khata note" placeholder="Optional khata history note" value={note} onChange={e=>setNote(e.target.value)}/> : null}
              {problem && <p role="alert" className="text-rose-600">{problem}</p>}
              {q && q.extra > 0 && <div role="alert" className="bg-amber-50 text-amber-900 p-3 rounded-xl">Refund exceeds the remaining net bill by <b>{money(q.extra)}</b>. This is an extra payment by the shop.</div>}
              {q && <div className="rounded-xl p-3 space-y-1 bg-emerald-50 text-emerald-900" aria-live="polite">
                <div className="flex justify-between">Discount deducted <b>− {money(q.discount)}</b></div>
                <div className="flex justify-between font-bold text-base">Total refund <span>{money(q.refund)}</span></div>
                <div className="flex justify-between">Deduct from khata <b>{money(q.cut)}</b></div>
                <div className="flex justify-between font-bold">Pay in cash <span>{money(q.cash)}</span></div>
                {!q.full && <div className="flex justify-between">Discount left on bill <b>{money(q.remainingDiscount)}</b></div>}
                <div className="border-t border-emerald-200 pt-2 flex justify-between">Remaining bill total <b>{money(q.net)}</b></div>
                {sale.customer && <div className="flex justify-between">Overall khata after return <b>{money(q.due-q.cut)}</b></div>}
              </div>}
              <div className="flex gap-2">
                <button disabled={!q || busy} className="flex-1 bg-amber-500 rounded-xl p-3 font-bold text-white disabled:opacity-50" onClick={confirmReturn}>{busy?'Processing…':'Confirm Return'}</button>
                <button className="p-3 bg-slate-100 rounded-xl" onClick={()=>setActive(null)}>Cancel</button>
              </div>
            </fieldset>
          </section>
        </div>
      )}
    </div>
  )
}
