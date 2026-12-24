'use server';

import { prisma } from '@/src/lib/prisma';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from './auth';
import { cents, quote, type Request } from '../../src/lib/returnQuote';

export async function getSalesData() {
  const sales = await prisma.sale.findMany({
    where: { items: { some: {} } },
    include: {
      customer: true,
      returns: { select: { id: true }, take: 1 },
      installment: {
        include: {
          payments: {
            where: { notes: 'Advance Paid at POS Checkout' },
            orderBy: { paymentDate: 'asc' },
            take: 1,
            select: { amountPaid: true },
          },
        },
      },
      items: {
        include: {
          soldUnit: true,
          product: {
            include: { unit: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return { sales };
}

export async function processReturn(r: Request, preview: ReturnType<typeof quote>, expectedQty?: number) {
  const user = await getCurrentUser()
  if (!user) throw Error('Please sign in again.')
  const result = await prisma.$transaction(async tx => {
    const sale = await tx.sale.findUnique({
      where: {id:r.saleId}, include:{items:true,customer:true,installment:true}
    })
    if (!sale) throw Error('Invoice not found.')
    const q = quote(sale,r)
    const lines = sale.items.filter(i => r.itemId === undefined || r.itemId === i.id)
    if ((r.itemId !== undefined && lines[0]?.qty !== expectedQty) ||
        (Object.keys(q) as (keyof typeof q)[]).some(k => q[k] !== preview[k]))
      throw Error('Invoice or balance changed. Refresh and review again.')
    const restored = []
    for (const i of lines) {
      const qty = r.itemId === undefined ? i.qty : r.quantity!
      const base = i.baseQty ?? i.qty
      const stock = qty === i.qty ? base : base * qty / i.qty
      await tx.product.update({where:{id:i.productId},data:{stockQty:{increment:stock}}})
      if (qty === i.qty) await tx.saleItem.delete({where:{id:i.id}})
      else await tx.saleItem.update({where:{id:i.id},data:{
        qty:Number((i.qty-qty).toPrecision(14)),baseQty:base-stock,
        totalPrice:Math.max(0,i.totalPrice-q.gross/100)
      }})
      restored.push({productId:i.productId,qty,restocked:true})
    }
    // Keep the original invoice link and payment history even when all lines are returned.
    await tx.sale.update({where:{id:sale.id},data:{
      subtotal:q.subtotal/100,discountAmount:q.remainingDiscount/100,netTotal:q.net/100,
      returns:{create:{userId:user.id,refundAmount:q.refund/100,items:{create:restored}}}
    }})
    const note = 'Return Adjustment: ' + sale.invoiceNo + ' | Discount Rs. ' + q.discount/100 +
      ' | Extra Rs. ' + q.extra/100 + ' | Refund Rs. ' + q.refund/100 + ' | Cash Rs. ' + q.cash/100 + ' ' + (r.note?.trim() || '')
    if (sale.installment) {
      await tx.installment.update({where:{id:sale.installment.id},data:{
        totalAmount:q.net/100,remainingAmount:q.balance/100,paidAmount:(q.net-q.balance)/100,
        status:q.balance ? 'PENDING':'COMPLETED',
        payments:{create:{amountPaid:q.cut/100,notes:note}}
      }})
    } else if (q.cut && sale.customerId) {
      const bills = await tx.installment.findMany({
        where:{customerId:sale.customerId,status:'PENDING',remainingAmount:{gt:0}},
        orderBy:[{createdAt:'asc'},{id:'asc'}]
      })
      let left = q.cut
      for (const bill of bills) {
        if (!left) break
        const debt = cents(bill.remainingAmount)
        const applied = Math.min(left,debt)
        if (!applied) continue
        await tx.installment.update({where:{id:bill.id},data:{
          remainingAmount:(debt-applied)/100,paidAmount:(cents(bill.paidAmount)+applied)/100,
          status:debt===applied?'COMPLETED':'PENDING',
          payments:{create:{amountPaid:applied/100,notes:note}}
        }})
        left -= applied
      }
      if (left) throw Error('Not enough pending bills. Review the khata.')
    }
    if (q.cut && sale.customerId) await tx.customer.update({
      where:{id:sale.customerId},data:{totalDue:(q.due-q.cut)/100}
    })
    return q
  }, {isolationLevel:'Serializable',timeout:20000})
  for (const path of ['/sales','/inventory','/installments','/pos','/','/dashboard']) revalidatePath(path)
  return result
}
