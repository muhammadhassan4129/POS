export type Request = {
  saleId: string
  itemId?: string
  quantity?: number
  discount?: number
  khata?: number
  note?: string
}

type Invoice = {
  subtotal: number; netTotal: number; discountAmount: number
  paymentType: string; customer?: {totalDue: number} | null
  installment?: {remainingAmount: number; totalAmount: number; paidAmount: number} | null
  items: {id: string; qty: number; totalPrice: number}[]
}

export function cents(n: number) {
  const value = Math.round((n + Number.EPSILON) * 100)
  if (!Number.isSafeInteger(value) || n < 0) throw Error('Invalid amount.')
  return value
}

function entered(n: number) {
  const v = cents(n)
  if (Math.abs(n - v / 100) > 1e-8) throw Error('Use up to two decimal places.')
  return v
}

export function quote(s: Invoice, r: Request) {
  const sub = cents(s.subtotal), net = cents(s.netTotal), disc = sub - net
  const item = s.items.find(i => i.id === r.itemId)
  if (!s.items.length || (r.itemId !== undefined && !item)) throw Error('Already returned. Reload sales.')
  if (disc < 0 || Math.abs(disc - cents(s.discountAmount)) > 1 ||
      Math.abs(cents(s.items.reduce((v,i) => v + i.totalPrice, 0)) - sub) > 1)
    throw Error('Invoice totals do not match. Check the invoice first.')
  const qty = r.quantity ?? 0
  if (item && (!Number.isFinite(qty) || qty <= 0 || qty > item.qty || item.qty - qty === item.qty))
    throw Error('Enter a quantity within the available stock on this bill.')
  const full = !item || (qty === item.qty && s.items.length === 1)
  const gross = item && !full ? Math.min(sub, cents(item.totalPrice * qty / item.qty)) : sub
  const min = 0, max = Math.min(gross, disc)
  const discount = entered(r.discount ?? 0)
  if (discount < min || discount > max) throw Error('Discount must be Rs. ' + min/100 + ' to ' + max/100)
  const refund = gross - discount
  // Never carry an over-refund as negative debt on the remaining items.
  const extra = Math.max(0,refund-net)
  const remainingNet = Math.max(0,net-refund)
  const inst = s.installment
  const due = cents(s.customer?.totalDue ?? 0)
  if ((s.paymentType === 'INSTALLMENT') !== !!inst || (inst &&
      (!s.customer || cents(inst.totalAmount) !== net || Math.abs(cents(inst.paidAmount) + cents(inst.remainingAmount) - net) > 1 ||
       cents(inst.remainingAmount) > Math.min(net,due))))
    throw Error('Check installment balances before returning.')
  const limit = Math.min(refund,due)
  const cut = inst ? Math.min(refund,cents(inst.remainingAmount)) : entered(r.khata ?? 0)
  if (cut > limit) throw Error('Maximum khata deduction is Rs. ' + limit/100)
  return {full,gross,min,max,extra,discount,refund,due,limit,cut,cash:refund-cut,
    subtotal:sub-gross,remainingDiscount:sub-gross-remainingNet,net:remainingNet,
    balance:inst ? cents(inst.remainingAmount)-cut : 0}
}
