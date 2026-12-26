'use server';

import { saleUnits } from '../../src/lib/saleUnits';
import { prisma } from '@/src/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function getPosData() {
  const products = await prisma.product.findMany({
    include: { category: true, unit: true },
    where: { stockQty: { gt: 0 } },
    orderBy: { name: 'asc' },
  });

  const customers = await prisma.customer.findMany({ orderBy: { name: 'asc' } });

  return { products, customers };
}

export async function createSale(data: {
  customerId?: string;
  items: Array<{ productId: string; qty: number; unitPrice: number; isSaleApplied: boolean; totalPrice: number; unitId?: string }>;
  subtotal: number;
  discountAmount: number;
  netTotal: number;
  paymentType: string;
  advancePaid?: number;
}) {
  const user = await prisma.user.findFirst();
  if (!user) throw new Error("No user found");

  // Products fetch karo (unit conversion nikalne ke liye)
  const products = await prisma.product.findMany({
    where: { id: { in: data.items.map((i) => i.productId) } },
    include: { unit: true },
  });

  // Har item ka baseQty (product ki unit ke conversion se)
  // e.g. Unit "Meter" pe conversion 4 hai => 1 qty = 4 meter katega
  const processedItems = data.items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    const conv =
      product?.unit?.conversionQty && product.unit.conversionQty > 0
        ? product.unit.conversionQty
        : 1;

    return {
      ...item,
      baseQty: item.qty * conv,
      soldUnitId: product?.unitId || null,
    };
  });

  // Updating one row serializes checkouts and the one-time switch to live numbering.
  const sale = await prisma.$transaction(async tx => {
    let invoiceNo: string;
    do {
      const counter = await tx.invoiceCounter.update({
        where: { id: 1 }, data: { lastNumber: { increment: 1 } },
      });
      const prefix = counter.live ? 'INV-' : 'INV-T';
      invoiceNo = prefix + String(counter.lastNumber).padStart(4, '0');
    } while (await tx.sale.findUnique({ where: { invoiceNo }, select: { id: true } }));

    const sale = await tx.sale.create({
      data: {
        invoiceNo,
        userId: user.id,
        customerId: data.customerId || null,
        subtotal: data.subtotal,
        discountAmount: data.discountAmount,
        netTotal: data.netTotal,
        paymentType: data.paymentType,
        items: {
          create: processedItems.map((item) => ({
            productId: item.productId,
            qty: item.qty,
            unitPrice: item.unitPrice,
            isSaleApplied: item.isSaleApplied,
            totalPrice: item.totalPrice,
            soldUnitId: item.soldUnitId,
            baseQty: item.baseQty,
          })),
        },
      },
    });

    // Stock baseQty se kamega (1 suit = 4 meter => 4 minus)
    for (const item of processedItems) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQty: { decrement: item.baseQty } },
      });
    }

    // Udhaar/Khata sale handling
    if (data.paymentType === 'INSTALLMENT' && data.customerId) {
      const advance = Number(data.advancePaid) || 0;
      const remaining = Math.max(0, data.netTotal - advance);

      await tx.installment.create({
        data: {
          saleId: sale.id,
          customerId: data.customerId,
          totalAmount: data.netTotal,
          paidAmount: advance,
          remainingAmount: remaining,
          status: remaining === 0 ? 'COMPLETED' : 'PENDING',
          ...(advance > 0 && {
            payments: { create: { amountPaid: advance, notes: 'Advance Paid at POS Checkout' } },
          }),
        },
      });

      await tx.customer.update({
        where: { id: data.customerId },
        data: { totalDue: { increment: remaining } },
      });
    }

    return sale;
  }, { maxWait: 10000, timeout: 20000 });

  revalidatePath('/');
  revalidatePath('/sales');
  revalidatePath('/inventory');
  revalidatePath('/pos');
  revalidatePath('/installments');
  return {
    ...sale,
    receiptUnits: processedItems.map(item => saleUnits(
      item.qty, products.find(p => p.id === item.productId)?.unit, item.baseQty
    )),
  };
}

// POS Modal se Quick Customer Create karna
export async function addCustomerQuick(formData: FormData) {
  const name = formData.get('name') as string;
  const phone = (formData.get('phone') as string) || null;
  const cnic = (formData.get('cnic') as string) || null;

  if (!name) return null;

  const newCustomer = await prisma.customer.create({
    data: {
      name,
      phone: phone || undefined,
      cnic: cnic || undefined,
    },
  });

  revalidatePath('/pos');
  revalidatePath('/installments');
  return newCustomer;
}