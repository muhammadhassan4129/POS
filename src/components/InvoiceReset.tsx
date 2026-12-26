'use client';

import { useState } from 'react';
import { startLiveInvoices } from '@/app/actions/invoiceReset';

export default function InvoiceReset() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function reset() {
    if (busy || !window.confirm('Finish testing? The next sale will be INV-0001. This can only be done once. All test records, balances, stock changes and report totals will remain.')) return;
    setBusy(true);
    try {
      const changed = await startLiveInvoices();
      setMessage(changed ? 'Live numbering activated.' : 'Live numbering already active.');
    } catch {
      setMessage('Could not activate. Refresh and check the counter and INV-0001 before retrying.');
    } finally {
      setBusy(false);
    }
  }
  return <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
    <button type="button" disabled={busy} onClick={reset}
      className="rounded-lg border border-indigo-200 bg-white px-3 py-2 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
      {busy ? 'Starting…' : 'Reset Invoice Number'}
    </button>
    <span role="status">{message || 'Testing series · Start live invoices at INV-0001 once testing is complete.'}</span>
  </div>;
}
