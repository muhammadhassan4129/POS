'use server';

import { getCurrentUser } from '@/app/actions/auth';
import { prisma } from '@/src/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function startLiveInvoices() {
  const user = await getCurrentUser();
  if (user?.role !== 'SUPER_ADMIN') throw Error('Super Admin required');
  const changed = await prisma.$transaction(async tx => {
    const result = await tx.invoiceCounter.updateMany({
      where: { id: 1, live: false },
      data: { live: true, lastNumber: 0 },
    });
    if (!result.count) return false;
    if (await tx.sale.findUnique({where: {invoiceNo: 'INV-0001'}}))
      throw Error('Invoice number already issued');
    return true;
  });
  revalidatePath('/');
  return changed;
}
