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

type PrinterUSB = {
  opened: boolean;
  configurations: { configurationValue: number }[];
  configuration: null | { interfaces: {
    interfaceNumber: number;
    alternate: { alternateSetting: number };
    alternates: {
      alternateSetting: number;
      interfaceClass: number;
      endpoints: { direction: string; type: string; endpointNumber: number }[];
    }[];
  }[] };
  open(): Promise<void>;
  close(): Promise<void>;
  selectConfiguration(value: number): Promise<void>;
  claimInterface(n: number): Promise<void>;
  selectAlternateInterface(n: number, setting: number): Promise<void>;
  transferOut(endpoint: number, data: Uint8Array): Promise<{status: string; bytesWritten: number}>;
};

// Render the same receipt in isolation, without the browser's page margins.
async function receiptPixels(source: HTMLElement) {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:64mm;pointer-events:none';
  const root = host.attachShadow({mode:'closed'});
  const style = document.createElement('style');
  style.textContent = RECEIPT_CSS;
  const copy = source.cloneNode(true) as HTMLElement;
  copy.style.paddingBottom = '0';
  const footer = copy.querySelector<HTMLElement>('.receipt-footer');
  if (footer) footer.style.paddingBottom = '0';
  root.append(style, copy);
  document.body.append(host);
  try {
    const rect = copy.getBoundingClientRect();
    const height = Math.ceil(rect.height) + 2;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = Math.ceil(height * 512 / rect.width);
    if (!rect.width || canvas.height > 16000) throw Error('Receipt too long for USB printing.');
    const xml = new XMLSerializer();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="${canvas.height}" viewBox="0 0 ${rect.width} ${height}" preserveAspectRatio="none">
      <foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${xml.serializeToString(style)}${xml.serializeToString(copy)}</div></foreignObject></svg>`;
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await image.decode();
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Receipt rendering unavailable.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,512,canvas.height);
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,512,canvas.height);
  } finally {
    host.remove();
  }
}

async function sendReceipt(device: PrinterUSB, pixels: ImageData, beforeWrite: () => void) {
  // Center 512 dots on the 576-dot print head. Keep each raster command small.
  const packed = new Uint8Array(72 * pixels.height);
  let rows = 0;
  for (let y = 0; y < pixels.height; y++) {
    for (let x = 0; x < 512; x++) {
      if (pixels.data[(y * 512 + x) * 4] < 175) {
        packed[y * 72 + 4 + (x >> 3)] |= 128 >> (x & 7);
        rows = y + 1;
      }
    }
  }
  if (!rows) throw Error('Empty receipt.');
  await device.open();
  try {
    if (!device.configuration) await device.selectConfiguration(device.configurations[0].configurationValue);
    const ports = device.configuration?.interfaces.flatMap(i => i.alternates.flatMap(a =>
      a.endpoints.filter(e => e.direction === 'out' && e.type === 'bulk').map(e => ({i,a,e})))) ?? [];
    const port = ports.find(p => p.a.interfaceClass === 7) ?? ports.find(p => p.a.interfaceClass === 255);
    if (!port) throw Error('No USB printer output found.');
    const {i,a,e} = port;
    await device.claimInterface(i.interfaceNumber);
    if (i.alternate.alternateSetting !== a.alternateSetting)
      await device.selectAlternateInterface(i.interfaceNumber, a.alternateSetting);
    const write = async (bytes: Uint8Array) => {
      const result = await device.transferOut(e.endpointNumber, bytes);
      if (result.status !== 'ok' || result.bytesWritten !== bytes.length)
        throw Error('Incomplete transfer. Check the paper before retrying.');
    };
    beforeWrite();
    await write(Uint8Array.of(27,64));
    for (let y = 0; y < rows; y += 48) {
      const count = Math.min(48, rows-y);
      const packet = new Uint8Array(8 + count * 72);
      packet.set([29,118,48,0,72,0,count,0]);
      packet.set(packed.subarray(y*72,(y+count)*72),8);
      await write(packet);
    }
    // Seven line feeds, followed by the tested partial cut.
    await write(Uint8Array.of(10,10,10,10,10,10,10,29,86,1));
  } finally {
    if (device.opened) await device.close().catch(() => {});
  }
}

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
  const [usbMessage, setUsbMessage] = useState('');
  const printOnce = async () => {
    if (isPrinting) return;
    const usb = (navigator as Navigator & {usb?: {
      requestDevice(options: {filters: {vendorId: number; productId: number}[]}): Promise<PrinterUSB>;
    }}).usb;
    const receipt = document.getElementById('thermal-receipt-container');
    setUsbMessage('');
    const windows = /Windows/i.test(navigator.userAgent);
    if (!usb || !receipt || (!windows && !/Macintosh/.test(navigator.userAgent))) {
      return handlePrintReceipt();
    }
    let transferStarted = false;
    setIsPrinting(true);
    try {
      const device = await usb.requestDevice({filters:[{vendorId:0x0416,productId:0x5011}]});
      await sendReceipt(device, await receiptPixels(receipt), () => { transferStarted = true; });

    } catch (error) {
      if (windows && !transferStarted && window.confirm(
        'USB not connected. Use Windows browser printing with extra bottom spacing instead?'
      )) {
        setIsPrinting(false);
        return handlePrintReceipt();
      }
      setUsbMessage(error instanceof Error && error.name === 'NotFoundError'
        ? 'No printer selected.'
        : 'USB print failed. ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsPrinting(false);
    }
  };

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

              ${/Windows/i.test(navigator.userAgent) ? `
                @media print {
                  body #thermal-receipt-container { padding-bottom: 0 !important; }
                  #thermal-receipt-container .receipt-footer { padding-bottom: 0 !important; }
                  /* A tiny ink mark keeps drivers from trimming all trailing whitespace. */
                  #thermal-receipt-container::after {
                    content: "";
                    display: block;
                    width: 0.3mm;
                    height: 25mm;
                    margin: 0 auto;
                    border-bottom: 0.25mm solid black;
                  }
                }
              ` : ''}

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

          {usbMessage && <p role="status" className="mt-2 text-xs text-slate-700">{usbMessage}</p>}
          <div className="flex gap-2 mt-5">

            <button
              type="button"
              disabled={isPrinting}
              onClick={printOnce}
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