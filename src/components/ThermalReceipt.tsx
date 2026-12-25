'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer } from 'lucide-react';

// ==========================================
// RECEIPT PRINT SETTINGS
// ==========================================

// Left and right alignment - already perfect
const PRINT_LEFT_MARGIN = '1.5mm';

// Top spacing
const PRINT_TOP_SPACE = '0mm';

// Bottom spacing
const PRINT_BOTTOM_SPACE = '12.5mm';

// ==========================================
// ORIGINAL RECEIPT DESIGN
// ==========================================

const RECEIPT_CSS = `
  #thermal-receipt-container,
  #thermal-receipt-container * {
    box-sizing: border-box;
    color: #000000;
    text-shadow: none;
    box-shadow: none;
  }

  #thermal-receipt-container {
    display: block;
    width: 64mm;
    max-width: 100%;
    margin: 0 auto;
    padding: ${PRINT_TOP_SPACE} 2mm ${PRINT_BOTTOM_SPACE};
    background: #ffffff;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    font-weight: 500;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
    overflow: visible;
  }

  #thermal-receipt-container h2,
  #thermal-receipt-container p {
    margin: 0;
  }

  .receipt-header {
    text-align: center;
    padding: 0 0 1.5mm;
    margin-top: 0;
  }

  #thermal-receipt-container .receipt-shop-name {
    font-size: 19px;
    font-weight: 700;
    line-height: 1.15;
    text-align: center;
    text-transform: uppercase;
    margin-top: 0;
    margin-bottom: 4px;
    overflow-wrap: anywhere;
  }

  #thermal-receipt-container .receipt-shop-info {
    font-size: 11px;
    font-weight: 500;
    line-height: 1.2;
    text-align: center;
    margin: 1px 0;
    overflow-wrap: anywhere;
  }

  .receipt-title {
    font-size: 13px;
    font-weight: 700;
    text-align: center;
    padding: 3px 0;
    margin-bottom: 4px;
    border-top: 1px dashed #000000;
    border-bottom: 1px dashed #000000;
  }

  .receipt-details {
    margin-bottom: 4px;
  }

  .receipt-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 4px;
    margin: 2px 0;
    font-size: 11px;
    font-weight: 500;
  }

  .receipt-row > span:first-child {
    flex: 1;
    min-width: 0;
  }

  .receipt-row > span:last-child {
    text-align: right;
    max-width: 65%;
    min-width: 0;
    overflow-wrap: anywhere;
    font-weight: 700;
  }

  .receipt-divider {
    border: none;
    border-top: 1px dashed #000000;
    margin: 4px 0;
  }

  .receipt-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    border-spacing: 0;
    font-size: 11px;
  }

  .receipt-table thead th {
    padding: 3px 0;
    font-size: 11px;
    font-weight: 700;
    border-top: 1px solid #000000;
    border-bottom: 1px solid #000000;
  }

  .receipt-table tbody td {
    padding: 3px 0;
    font-size: 11px;
    font-weight: 600;
    vertical-align: top;
    border-bottom: 1px dashed #000000;
    overflow-wrap: anywhere;
  }

  .receipt-item-name {
    font-size: 12px;
    font-weight: 700;
    line-height: 1.15;
    padding-right: 3px;
    overflow-wrap: anywhere;
  }

  .receipt-item-rate {
    font-size: 10px;
    font-weight: 500;
    line-height: 1.15;
    margin-top: 1px;
    overflow-wrap: anywhere;
  }

  .receipt-totals {
    padding-top: 3px;
  }

  .receipt-net-total {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.2;
    padding: 4px 0;
    margin: 4px 0;
    border-top: 1.5px solid #000000;
    border-bottom: 1.5px solid #000000;
  }

  .receipt-net-total > span:last-child {
    text-align: right;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .receipt-payment-row {
    font-size: 11px;
    font-weight: 600;
    margin: 3px 0;
  }

  .receipt-balance {
    font-size: 12px;
    font-weight: 700;
    padding: 3px 0;
    margin-top: 3px;
    border-top: 1px dashed #000000;
  }

  .receipt-payment-status {
    font-size: 12px;
    font-weight: 700;
    text-align: center;
    border: 1px solid #000000;
    padding: 3px 2px;
    margin: 4px 0;
  }

  .receipt-footer {
    text-align: center;
    border-top: 1px dashed #000000;
    padding-top: 4px;
    padding-bottom: 2mm;
    margin-top: 4px;
    overflow-wrap: anywhere;
  }

  #thermal-receipt-container .receipt-footer-message {
    font-size: 10px;
    font-weight: 600;
    line-height: 1.2;
  }

  #thermal-receipt-container .receipt-footer-visit {
    font-size: 10px;
    font-weight: 500;
    margin-top: 2px;
  }

  @media print {
    .receipt-header,
    .receipt-table tr,
    .receipt-net-total,
    .receipt-payment-status,
    .receipt-footer {
      break-inside: avoid;
      page-break-inside: avoid;
    }
  }
`;

// ==========================================
// THERMAL RECEIPT COMPONENT
// ==========================================

export default function ThermalReceipt({
  completedSale,
  settings,
  onClose,
}: {
  completedSale: any;
  settings?: {
    storeName?: string;
    address?: string | null;
    phone?: string | null;
    receiptFooterMsg?: string | null;
  } | null;
  onClose: () => void;
}) {
  const [isPrinting, setIsPrinting] = useState(false);

  // ==========================================
  // CURRENCY FORMATTER
  // ==========================================

  const formatAmount = (amount: any) => {
    return Number(amount ?? 0).toLocaleString('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

  // ==========================================
  // THERMAL RECEIPT PRINT FUNCTION
  // ==========================================

  const handlePrintReceipt = async () => {
    if (isPrinting) return;

    const receipt = document.getElementById(
      'thermal-receipt-container'
    );

    if (!receipt) {
      alert('Receipt not found!');
      return;
    }

    setIsPrinting(true);

    // Remove previous printing frame
    document.getElementById('pos-print-frame')?.remove();

    // Create separate printing frame
    const iframe = document.createElement('iframe');

    iframe.id = 'pos-print-frame';
    iframe.title = 'Thermal Receipt Print';

    iframe.style.position = 'fixed';
    iframe.style.left = '-10000px';
    iframe.style.top = '0';
    iframe.style.width = '80mm';
    iframe.style.height = '100vh';
    iframe.style.border = 'none';

    document.body.appendChild(iframe);

    const printWindow = iframe.contentWindow;
    const printDocument = iframe.contentDocument;

    if (!printWindow || !printDocument) {
      iframe.remove();
      setIsPrinting(false);

      alert('Unable to initialize printing.');
      return;
    }

    const cleanup = () => {
      iframe.remove();
      setIsPrinting(false);
    };

    try {
      printDocument.open();

      printDocument.write(`
        <!DOCTYPE html>
        <html lang="en">

          <head>
            <meta charset="UTF-8" />

            <meta
              name="viewport"
              content="width=device-width, initial-scale=1"
            />

            <title>Sales Receipt</title>

            <style>

              @page {
                size: auto;
                margin: 0;
              }

              html, body {
                width: 100%;
                height: auto;
                min-height: 0;
                margin: 0;
                padding: 0;
                background: #ffffff;
                color: #000000;
                overflow: visible;
                font-family: Arial, Helvetica, sans-serif;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }

              * {
                box-sizing: border-box;
              }

              ${RECEIPT_CSS}

              @media print {

                #thermal-receipt-container {
                  display: block !important;
                  position: static !important;

                  width: 64mm !important;
                  max-width: 100% !important;
                  height: auto !important;

                  margin: 0 0 0 ${PRINT_LEFT_MARGIN} !important;

                  padding:
                    ${PRINT_TOP_SPACE}
                    2mm
                    ${PRINT_BOTTOM_SPACE} !important;

                  visibility: visible !important;
                  background: #ffffff !important;
                  color: #000000 !important;
                  overflow: visible !important;
                }

                #thermal-receipt-container * {
                  visibility: visible !important;
                  color: #000000 !important;
                  opacity: 1 !important;
                  text-shadow: none !important;
                }

                .receipt-header {
                  padding-top: 0 !important;
                  margin-top: 0 !important;
                }

                .receipt-shop-name {
                  margin-top: 0 !important;
                  padding-top: 0 !important;
                }
              }

            </style>
          </head>

          <body></body>

        </html>
      `);

      printDocument.close();

      // ==========================================
      // CLONE RECEIPT
      // ==========================================

      const receiptClone = printDocument.importNode(
        receipt,
        true
      );

      printDocument.body.appendChild(receiptClone);

      // Wait for fonts
      await printDocument.fonts.ready;

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      if (!printDocument.body.textContent?.trim()) {
        throw new Error('Receipt content is empty.');
      }

      // Remove print frame after printing
      printWindow.addEventListener(
        'afterprint',
        () => {
          setTimeout(cleanup, 500);
        },
        { once: true }
      );

      // ==========================================
      // RECEIPT WIDTH AND POSITION
      // ==========================================

      receiptClone.style.width = '64mm';
      receiptClone.style.maxWidth = '64mm';

      // Left and right position unchanged
      receiptClone.style.margin =
        `0 0 0 ${PRINT_LEFT_MARGIN}`;

      // Top and bottom spacing
      receiptClone.style.padding =
        `${PRINT_TOP_SPACE} 2mm ${PRINT_BOTTOM_SPACE}`;

      receiptClone.style.boxSizing = 'border-box';

      // ==========================================
      // AUTOMATIC PAPER HEIGHT
      // ==========================================

      const heightPx = Math.max(
        receiptClone.scrollHeight,
        receiptClone.getBoundingClientRect().height
      );

      if (!Number.isFinite(heightPx) || heightPx <= 0) {
        throw new Error(
          'Unable to measure receipt height.'
        );
      }

      // Original paper height calculation
      const heightMm =
        Math.ceil((heightPx * 25.4) / 96) + 3;

      const pageStyle =
        printDocument.createElement('style');

      pageStyle.textContent = `
        @page {
          size: 80mm ${heightMm}mm;
          margin: 0;

          @top-left {
            content: none;
          }

          @top-center {
            content: none;
          }

          @top-right {
            content: none;
          }

          @bottom-left {
            content: none;
          }

          @bottom-center {
            content: none;
          }

          @bottom-right {
            content: none;
          }
        }

        @media print {

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            min-height: 0 !important;
            height: auto !important;
          }

          #thermal-receipt-container {
            width: 64mm !important;
            max-width: 64mm !important;

            margin: 0 0 0 ${PRINT_LEFT_MARGIN} !important;

            padding:
              ${PRINT_TOP_SPACE}
              2mm
              ${PRINT_BOTTOM_SPACE} !important;

            height: auto !important;
            min-height: 0 !important;
          }

          .receipt-header {
            margin-top: 0 !important;
            padding-top: 0 !important;
          }

          .receipt-shop-name {
            margin-top: 0 !important;
            padding-top: 0 !important;
          }
        }
      `;

      printDocument.head.appendChild(pageStyle);

      console.info(
        'Requested receipt paper size:',
        `80 x ${heightMm} mm`
      );

      printWindow.focus();
      printWindow.print();

      setIsPrinting(false);

    } catch (error) {
      console.error(
        'Receipt printing failed:',
        error
      );

      cleanup();

      alert(
        'Receipt printing failed. Please try again.'
      );
    }
  };

  // ==========================================
  // RECEIPT PREVIEW
  // ==========================================

  return createPortal(
    <>
      <style>{RECEIPT_CSS}</style>

      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">

        <div className="bg-white rounded-2xl p-5 w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl">

          {/* RECEIPT START */}

          <div id="thermal-receipt-container">

            {/* STORE HEADER */}

            <div className="receipt-header">

              <h2 className="receipt-shop-name">
                {settings?.storeName || 'FABRIC POS SHOP'}
              </h2>

              {settings?.address && (
                <p className="receipt-shop-info">
                  {settings.address}
                </p>
              )}

              {settings?.phone && (
                <p className="receipt-shop-info">
                  Tel: {settings.phone}
                </p>
              )}

            </div>

            {/* RECEIPT TITLE */}

            <div className="receipt-title">
              {completedSale.isManual
                ? 'MANUAL RECEIPT'
                : 'SALES RECEIPT'}
            </div>

            {/* RECEIPT INFORMATION */}

            <div className="receipt-details">

              <div className="receipt-row">

                <span>
                  {completedSale.isManual
                    ? 'Ref #:'
                    : 'Invoice #:'}
                </span>

                <span>
                  #{completedSale.invoiceNo}
                </span>

              </div>

              <div className="receipt-row">

                <span>Date:</span>

                <span>
                  {new Date(
                    completedSale.createdAt ||
                      completedSale.receiptDate
                  ).toLocaleDateString('en-GB')}
                </span>

              </div>

              <div className="receipt-row">

                <span>Time:</span>

                <span>
                  {new Date(
                    completedSale.createdAt ||
                      completedSale.receiptDate
                  ).toLocaleTimeString('en-PK', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })}
                </span>

              </div>

              <div className="receipt-row">

                <span>Customer:</span>

                <span>
                  {completedSale.customerName ||
                    'Walk-in Customer'}
                </span>

              </div>

              <div className="receipt-row">

                <span>Payment:</span>

                <span>
                  {completedSale.paymentType === 'INSTALLMENT'
                    ? 'UDHAAR / KHATA'
                    : completedSale.paymentType || 'CASH'}
                </span>

              </div>

            </div>

            {/* PRODUCT ITEMS */}

            <table className="receipt-table">

              <thead>
                <tr>

                  <th
                    style={{
                      width: '45%',
                      textAlign: 'left',
                    }}
                  >
                    ITEM
                  </th>

                  <th
                    style={{
                      width: '26%',
                      textAlign: 'center',
                    }}
                  >
                    QTY
                  </th>

                  <th
                    style={{
                      width: '29%',
                      textAlign: 'right',
                    }}
                  >
                    AMOUNT
                  </th>

                </tr>
              </thead>

              <tbody>

                {completedSale.items.map((it: any) => (

                  <tr key={it.id ?? it.productId}>

                    <td>

                      <div className="receipt-item-name">
                        {it.name}
                      </div>

                      <div className="receipt-item-rate">
                        Rs. {formatAmount(it.unitPrice)}
                        /{it.units.code}
                      </div>

                    </td>

                    <td
                      style={{
                        textAlign: 'center',
                      }}
                    >

                      {it.units.amount}

                      {it.units.detail && (
                        <div className="receipt-item-rate">
                          ({it.units.detail})
                        </div>
                      )}

                    </td>

                    <td
                      style={{
                        textAlign: 'right',
                      }}
                    >
                      {formatAmount(it.totalPrice)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {/* BILL TOTALS */}

            <div className="receipt-totals">

              <div className="receipt-row">

                <span>Total Items:</span>

                <span>
                  {completedSale.items.length}
                </span>

              </div>

              <div className="receipt-row">

                <span>Subtotal:</span>

                <span>
                  Rs. {formatAmount(completedSale.subtotal)}
                </span>

              </div>

              {Number(completedSale.discountAmount) > 0 && (

                <div className="receipt-row">

                  <span>Discount:</span>

                  <span>
                    -Rs.{' '}
                    {formatAmount(
                      completedSale.discountAmount
                    )}
                  </span>

                </div>

              )}

              {/* NET TOTAL */}

              <div className="receipt-net-total">

                <span>NET TOTAL</span>

                <span>
                  Rs. {formatAmount(completedSale.netTotal)}
                </span>

              </div>

              {/* CASH CUSTOMER */}

              {completedSale.paymentType === 'CASH' && (
                <>

                  <div className="receipt-row receipt-payment-row">

                    <span>Cash Paid:</span>

                    <span>
                      Rs.{' '}
                      {formatAmount(completedSale.netTotal)}
                    </span>

                  </div>

                  <div className="receipt-payment-status">
                    FULLY PAID
                  </div>

                </>
              )}

              {/* UDHAAR / KHATA CUSTOMER */}

              {completedSale.paymentType === 'INSTALLMENT' && (
                <>

                  <div className="receipt-row receipt-payment-row">

                    <span>Advance Paid:</span>

                    <span>
                      Rs.{' '}
                      {formatAmount(
                        completedSale.advancePaid
                      )}
                    </span>

                  </div>

                  <div className="receipt-row receipt-balance">

                    <span>Khata Due:</span>

                    <span>
                      Rs.{' '}
                      {formatAmount(
                        completedSale.remainingAmount
                      )}
                    </span>

                  </div>

                  <div className="receipt-payment-status">

                    {Number(
                      completedSale.remainingAmount
                    ) <= 0
                      ? 'FULLY PAID'
                      : Number(
                          completedSale.netTotal -
                            completedSale.remainingAmount
                        ) > 0
                        ? 'PARTIALLY PAID'
                        : 'UNPAID / KHATA'}

                  </div>

                </>
              )}

            </div>

            {/* MANUAL RECEIPT NOTE */}

            {completedSale.isManual && (
              <p
                style={{
                  textAlign: 'center',
                  fontSize: '10px',
                  marginTop: '4px',
                }}
              >
                Manual receipt - not recorded in POS
              </p>
            )}

            {/* RECEIPT FOOTER */}

            <div className="receipt-footer">

              <p className="receipt-footer-message">

                {settings?.receiptFooterMsg ||
                  'Thank you for shopping!'}

              </p>

              <p className="receipt-footer-visit">
                Please visit again!
              </p>

            </div>

          </div>

          {/* RECEIPT END */}

          {/* MODAL ACTIONS */}

          <div className="flex gap-2 mt-5">

            <button
              type="button"
              disabled={isPrinting}
              onClick={handlePrintReceipt}
              className="flex-1 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-200/50"
            >

              <Printer className="w-4 h-4" />

              {isPrinting
                ? 'Preparing Receipt...'
                : 'Print Receipt'}

            </button>

            <button
              type="button"
              disabled={isPrinting}
              onClick={onClose}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-5 py-3 rounded-xl text-sm transition-all"
            >
              Close
            </button>

          </div>

        </div>

      </div>
    </>,
    document.body
  );
}