'use client';

import { saleUnits } from '../lib/saleUnits';
import { useState, useEffect } from 'react';
import ThermalReceipt from './ThermalReceipt';
import ManualReceiptModal from './ManualReceiptModal';
import { createSale, addCustomerQuick } from '@/app/actions/pos';

import {
  Search,
  ShoppingCart,
  UserPlus,
  Printer,
  X,
  CreditCard,
  Banknote,
  Trash2,
  Wallet,
  Plus,
  Minus,
  BadgeCheck,
  Store,
  Users,
  Coins,
  Package,
} from 'lucide-react';

function checkoutLabel(c: {
  name: string;
  fname?: string | null;
  village?: string | null;
  phone?: string | null;
}) {
  const father = c.fname?.trim();
  const phone = c.phone?.trim();
  return [
    c.name.trim(),
    father && `Father: ${father}`,
    c.village?.trim(),
    phone && `(${phone})`,
  ].filter(Boolean).join(' · ');
}

export default function PosClient({
  products,
  customers,
  settings,
}: {
  products: any[];
  customers: any[];
  settings?: any;
}) {
  const [cart, setCart] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [paymentType, setPaymentType] = useState('CASH');
  const [discount, setDiscount] = useState(0);

  const [advanceAmount, setAdvanceAmount] = useState<number>(0);

  const [isCustomerModalOpen, setIsCustomerModalOpen] =
    useState(false);

  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');

  const [completedSale, setCompletedSale] = useState<any>(null);
  const [isManualReceiptOpen, setIsManualReceiptOpen] = useState(false);

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const [cartLoaded, setCartLoaded] = useState(false);

  // ==========================================
  // LOCAL STORAGE
  // ==========================================

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('pos_cart');

      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);

        if (Array.isArray(parsedCart)) {
          setCart(parsedCart);
        }
      }
    } catch (error) {
      console.error('Failed to load cart:', error);
    } finally {
      setCartLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;

    localStorage.setItem('pos_cart', JSON.stringify(cart));
  }, [cart, cartLoaded]);

  useEffect(() => {
    if (paymentType === 'CASH') {
      setAdvanceAmount(0);
    }
  }, [paymentType]);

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
  // CART FUNCTIONS
  // ==========================================

  const cartUnits = (item: any) => saleUnits(item.qty,
    products.find(p => p.id === item.productId)?.unit ?? { shortCode: item.unitCode });

  const addToCart = (product: any) => {
    const unitPrice = Number(product.salePrice);

    setCart((previousCart) => {
      const existing = previousCart.find(
        (item) => item.productId === product.id
      );

      if (existing) {
        return previousCart.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                qty: item.qty + 1,
                totalPrice:
                  (item.qty + 1) * item.unitPrice,
              }
            : item
        );
      }

      return [
        ...previousCart,
        {
          productId: product.id,
          name: product.name,
          unitCode: product.unit?.shortCode || 'm',
          unitPrice,
          qty: 1,
          totalPrice: unitPrice,
        },
      ];
    });
  };

  const updateQty = (
    productId: string,
    qty: number
  ) => {
    if (!Number.isFinite(qty)) return;

    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }

    setCart((previousCart) =>
      previousCart.map((item) =>
        item.productId === productId
          ? {
              ...item,
              qty,
              totalPrice: qty * item.unitPrice,
            }
          : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((previousCart) =>
      previousCart.filter(
        (item) => item.productId !== productId
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('pos_cart');
  };

  // ==========================================
  // CALCULATIONS
  // ==========================================

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.totalPrice),
    0
  );

  const netTotal = Math.max(0, subtotal - discount);

  const calculatedAdvance =
    paymentType === 'INSTALLMENT'
      ? Math.max(0, Math.min(advanceAmount, netTotal))
      : 0;

  const remainingBalance =
    paymentType === 'INSTALLMENT'
      ? Math.max(0, netTotal - calculatedAdvance)
      : 0;

  // ==========================================
  // QUICK CUSTOMER REGISTRATION
  // ==========================================

  const handleQuickCustomerSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    const formData = new FormData();

    formData.append('name', custName);
    formData.append('phone', custPhone);

    try {
      const newCust = await addCustomerQuick(formData);

      if (newCust) {
        customers.push(newCust);

        setSelectedCustomer(newCust.id);
        setIsCustomerModalOpen(false);

        setCustName('');
        setCustPhone('');
      }
    } catch (error) {
      console.error('Customer creation failed:', error);
      alert('Unable to save customer.');
    }
  };

  // ==========================================
  // CHECKOUT
  // ==========================================

  const handleCheckout = async () => {
    if (cart.length === 0 || isCheckingOut) return;

    if (
      paymentType === 'INSTALLMENT' &&
      !selectedCustomer
    ) {
      alert(
        'Udhaar sale ke liye customer select karna zaroori hai!'
      );
      return;
    }

    setIsCheckingOut(true);

    try {
      const saleData = {
        customerId: selectedCustomer || undefined,

        items: cart.map((c) => ({
          productId: c.productId,
          qty: c.qty,
          unitPrice: c.unitPrice,
          isSaleApplied: false,
          totalPrice: c.totalPrice,
        })),

        subtotal,
        discountAmount: discount,
        netTotal,
        paymentType,
        advancePaid: calculatedAdvance,
        remainingAmount: remainingBalance,
      };

      const res = await createSale(saleData);

      setCompletedSale({
        ...res,

        items: cart.map((item, index) => ({ ...item, units: res.receiptUnits[index] })),

        customerName:
          customers.find(
            (c) => c.id === selectedCustomer
          )?.name || null,

        subtotal,
        discountAmount: discount,
        netTotal,
        paymentType,
        advancePaid: calculatedAdvance,
        remainingAmount: remainingBalance,

        receiptDate: new Date().toISOString(),
      });

      clearCart();

      setDiscount(0);
      setAdvanceAmount(0);
      setSelectedCustomer('');
      setPaymentType('CASH');

    } catch (error) {
      console.error('Checkout failed:', error);

      alert(
        'Sale could not be completed. Please verify the sale before trying again.'
      );

    } finally {
      setIsCheckingOut(false);
    }
  };

  // ==========================================
  // FILTER PRODUCTS
  // ==========================================

  const checkoutCustomer = customers.find(c => c.id === selectedCustomer);

  const filteredProducts = products.filter(
    (p) =>
      String(p.name || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      String(p.code || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6">

      {/* Receipt preview styles */}



      {/* PAGE HEADER */}

      <div className="mb-6">
        <div className="flex items-center justify-between">

          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <Store className="w-6 h-6 text-indigo-600" />
              Point of Sale
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Quick billing & inventory management
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-end">
            <button type="button" disabled={isCheckingOut || !!completedSale || isCustomerModalOpen} onClick={() => setIsManualReceiptOpen(true)} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">
              <Printer className="w-4 h-4" /> Manual Receipt
            </button>

          </div>

        </div>
      </div>

      {/* MAIN POS GRID */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* PRODUCT SECTION */}

        <div className="lg:col-span-7 space-y-4">

          {/* SEARCH BAR */}

          <div className="relative">

            <Search className="w-4 h-4 absolute left-4 top-3.5 text-slate-400" />

            <input
              type="text"
              placeholder="Search fabric name, code or barcode..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
              className="w-full bg-white border border-slate-200/60 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 shadow-sm transition-all"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}

          </div>

          {/* PRODUCT GRID */}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[calc(100vh-320px)] overflow-y-auto pr-1">

            {filteredProducts.length === 0 ? (

              <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200/60">

                <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />

                <p className="text-sm text-slate-500">
                  No products found
                </p>

                <p className="text-xs text-slate-400">
                  Try adjusting your search
                </p>

              </div>

            ) : (

              filteredProducts.map((p) => (

                <div
                  key={p.id}
                  onClick={() => addToCart(p)}
                  className="group bg-white rounded-xl border border-slate-200/60 p-4 hover:shadow-lg hover:border-indigo-200 cursor-pointer transition-all duration-200 flex flex-col justify-between"
                >

                  <div>

                    <div className="flex items-start justify-between mb-1">

                      <p className="font-semibold text-slate-800 text-sm line-clamp-1 group-hover:text-indigo-600 transition-colors">
                        {p.name}
                      </p>

                    </div>

                    {p.category?.name && (
                      <span className="inline-block text-[10px] font-medium text-indigo-600 bg-indigo-50/80 px-2 py-0.5 rounded-md mb-2 border border-indigo-100/50">
                        {p.category.name}
                      </span>
                    )}

                  </div>

                  <div>

                    <div className="flex items-center justify-between mt-2">

                      <p className="font-bold text-indigo-600 text-sm">
                        Rs. {formatAmount(p.salePrice)}
                        {saleUnits(1,p.unit).detail && <span className="block text-xs font-normal">per {saleUnits(1,p.unit).code} ({saleUnits(1,p.unit).detail})</span>}
                      </p>

                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-1 rounded-lg ${
                          p.stockQty <= 10
                            ? 'bg-red-50 text-red-600 border border-red-200'
                            : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        }`}
                      >
                        {p.stockQty}{' '}
                        {p.unit?.shortCode || 'm'}
                      </span>

                    </div>

                    <button
                      type="button"
                      className="mt-3 w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-semibold py-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    >

                      <Plus className="w-3 h-3 inline mr-1" />
                      Add to Cart

                    </button>

                  </div>

                </div>

              ))

            )}

          </div>

        </div>

        {/* CHECKOUT SECTION */}

        <div className="lg:col-span-5">

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5 space-y-4 sticky top-6">

            {/* CART HEADER */}

            <div className="flex justify-between items-center border-b border-slate-200/60 pb-4">

              <div>

                <h2 className="font-bold text-slate-800 flex items-center gap-2 text-sm">

                  <ShoppingCart className="w-4 h-4 text-indigo-600" />
                  Current Order

                </h2>

                <p className="text-xs text-slate-400 mt-0.5">
                  {cart.length} items in cart
                </p>

              </div>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-all"
                >
                  Clear All
                </button>
              )}

            </div>

            {/* CART ITEMS */}

            <div className="space-y-2 max-h-[280px] overflow-y-auto">

              {cart.length === 0 ? (

                <div className="text-center py-12">

                  <ShoppingCart className="w-12 h-12 text-slate-200 mx-auto mb-2" />

                  <p className="text-sm text-slate-400 font-medium">
                    Your cart is empty
                  </p>

                  <p className="text-xs text-slate-300">
                    Add products from the grid
                  </p>

                </div>

              ) : (

                cart.map((item) => (

                  <div
                    key={item.productId}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 hover:border-indigo-200 transition-all"
                  >

                    <div className="flex items-center justify-between">

                      <div className="flex-1">

                        <p className="font-semibold text-slate-800 text-sm">
                          {item.name}
                        </p>

                        <p className="text-[11px] text-slate-500 font-mono">
                          Rs. {formatAmount(item.unitPrice)}
                          {' / '}
                          {cartUnits(item).code}
                          {cartUnits(item).detail && <span className="block text-indigo-600">{cartUnits(item).text}</span>}
                        </p>

                      </div>

                      <div className="flex items-center gap-2">

                        <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200/60">

                          <button
                            type="button"
                            onClick={() =>
                              updateQty(
                                item.productId,
                                item.qty - 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-l-lg transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          <input
                            type="number"
                            step="1"
                            min="0.1"
                            value={item.qty}
                            onChange={(e) =>
                              updateQty(
                                item.productId,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-12 bg-transparent text-center font-mono text-slate-800 text-sm focus:outline-none"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              updateQty(
                                item.productId,
                                item.qty + 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-r-lg transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>

                        </div>

                        <span className="font-mono text-emerald-600 font-bold text-sm min-w-[70px] text-right">

                          Rs. {formatAmount(item.totalPrice)}

                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(item.productId)
                          }
                          className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                      </div>

                    </div>

                  </div>

                ))

              )}

            </div>

            {/* CUSTOMER AND PAYMENT */}

            <div className="border-t border-slate-200/60 pt-4 space-y-3">

              {/* CUSTOMER SELECTION */}

              <div>

                <label htmlFor="checkout-customer" className="text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">

                  <Users className="w-3.5 h-3.5" />
                  Customer

                </label>

                <div className="flex gap-2">

                  <select id="checkout-customer"
                    value={selectedCustomer}
                    onChange={(e) =>
                      setSelectedCustomer(e.target.value)
                    }
                    className="min-w-0 flex-1 truncate bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >

                    <option value="">
                      Walking Customer
                    </option>

                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{checkoutLabel(c)}</option>
                    ))}

                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setIsCustomerModalOpen(true)
                    }
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors border border-indigo-200"
                  >

                    <UserPlus className="w-3.5 h-3.5" />
                    New

                  </button>

                </div>

                {checkoutCustomer && (checkoutCustomer.fname?.trim() || checkoutCustomer.village?.trim()) && (
                  <p aria-live="polite" className="mt-1.5 text-xs leading-5 text-slate-600 [overflow-wrap:anywhere]">
                    {checkoutLabel(checkoutCustomer)}
                  </p>
                )}
              </div>

              {/* PAYMENT METHOD */}

              <div>

                <label className="text-xs font-medium text-slate-600 mb-1.5 flex items-center gap-1.5">

                  <Coins className="w-3.5 h-3.5" />
                  Payment Method

                </label>

                <div className="grid grid-cols-2 gap-2">

                  <button
                    type="button"
                    onClick={() => setPaymentType('CASH')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      paymentType === 'CASH'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-sm'
                        : 'bg-white border-slate-200/60 text-slate-600 hover:bg-slate-50'
                    }`}
                  >

                    <Banknote className="w-4 h-4" />
                    Full Cash

                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPaymentType('INSTALLMENT')
                    }
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      paymentType === 'INSTALLMENT'
                        ? 'bg-amber-50 border-amber-300 text-amber-700 shadow-sm'
                        : 'bg-white border-slate-200/60 text-slate-600 hover:bg-slate-50'
                    }`}
                  >

                    <CreditCard className="w-4 h-4" />
                    Udhaar / Khata

                  </button>

                </div>

              </div>

              {/* ADVANCE PAYMENT */}

              {paymentType === 'INSTALLMENT' && (

                <div className="bg-amber-50/50 border border-amber-200/60 p-3 rounded-xl">

                  <div className="flex justify-between items-center">

                    <label className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">

                      <Wallet className="w-3.5 h-3.5" />
                      Advance Cash Paid:

                    </label>

                    <input
                      type="number"
                      min="0"
                      max={netTotal}
                      value={advanceAmount || ''}
                      placeholder="0"
                      onChange={(e) =>
                        setAdvanceAmount(
                          Math.max(
                            0,
                            parseFloat(e.target.value) || 0
                          )
                        )
                      }
                      className="w-32 bg-white border border-amber-200/60 rounded-lg px-3 py-1.5 text-right font-mono text-amber-800 text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                    />

                  </div>

                  <p className="text-[10px] text-amber-600 mt-1">
                    Max advance: Rs. {formatAmount(netTotal)}
                  </p>

                </div>

              )}

              {/* CALCULATIONS */}

              <div className="space-y-1.5 text-xs font-mono bg-slate-50 p-3 rounded-xl border border-slate-200/60">

                <div className="flex justify-between text-slate-600">

                  <span>Subtotal:</span>

                  <span>
                    Rs. {formatAmount(subtotal)}
                  </span>

                </div>

                <div className="flex justify-between items-center text-slate-600">

                  <span>Discount:</span>

                  <input
                    type="number"
                    min="0"
                    value={discount || ''}
                    placeholder="0"
                    onChange={(e) =>
                      setDiscount(
                        Math.max(
                          0,
                          parseFloat(e.target.value) || 0
                        )
                      )
                    }
                    className="w-24 bg-white border border-slate-200/60 rounded-lg px-2 py-1 text-right font-mono text-slate-800 text-xs focus:outline-none focus:border-indigo-400"
                  />

                </div>

                <div className="flex justify-between text-sm font-bold text-emerald-600 pt-2 border-t border-slate-200/60">

                  <span>Net Total:</span>

                  <span>
                    Rs. {formatAmount(netTotal)}
                  </span>

                </div>

                {paymentType === 'INSTALLMENT' && (
                  <>

                    <div className="flex justify-between text-xs text-emerald-600 pt-1 border-t border-slate-200/60">

                      <span>Advance Received:</span>

                      <span>
                        Rs. {formatAmount(calculatedAdvance)}
                      </span>

                    </div>

                    <div className="flex justify-between text-xs font-bold text-amber-600">

                      <span>Balance Due:</span>

                      <span>
                        Rs. {formatAmount(remainingBalance)}
                      </span>

                    </div>

                  </>
                )}

              </div>

            </div>

            {/* CHECKOUT BUTTON */}

            <button
              type="button"
              disabled={cart.length === 0 || isCheckingOut}
              onClick={handleCheckout}
              className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl text-sm transition-all shadow-lg shadow-indigo-200/50 hover:shadow-indigo-300/50 flex items-center justify-center gap-2"
            >

              <BadgeCheck className="w-4 h-4" />

              {isCheckingOut
                ? 'Processing Sale...'
                : 'Complete Sale & Generate Bill'}

            </button>

          </div>

        </div>

      </div>

      {/* ==========================================
          QUICK CUSTOMER MODAL
      ========================================== */}

      {isCustomerModalOpen && (

        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">

          <div className="bg-white rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl border border-slate-200/60">

            <div className="flex justify-between items-center">

              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">

                <UserPlus className="w-4 h-4 text-indigo-600" />
                New Customer

              </h3>

              <button
                type="button"
                onClick={() =>
                  setIsCustomerModalOpen(false)
                }
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-all"
              >

                <X className="w-4 h-4" />

              </button>

            </div>

            <form
              onSubmit={handleQuickCustomerSubmit}
              className="space-y-3"
            >

              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={custName}
                onChange={(e) =>
                  setCustName(e.target.value)
                }
                className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />

              <input
                type="text"
                placeholder="Phone Number (Optional)"
                value={custPhone}
                onChange={(e) =>
                  setCustPhone(e.target.value)
                }
                className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-indigo-200/50"
              >

                Save & Select Customer

              </button>

            </form>

          </div>

        </div>

      )}

      {/* ==========================================
          PROFESSIONAL THERMAL RECEIPT
      ========================================== */}

      {isManualReceiptOpen && (
        <ManualReceiptModal
          onClose={() => setIsManualReceiptOpen(false)}
          onGenerate={(receipt) => {
            setIsManualReceiptOpen(false);
            setCompletedSale({ ...receipt, items: receipt.items.map(it => ({ ...it, units: saleUnits(it.qty, { shortCode: it.unitCode }) })) });
          }}
        />
      )}

      {completedSale && (
        <ThermalReceipt completedSale={completedSale} settings={settings} onClose={() => setCompletedSale(null)} />
      )}
    </div>
  );
}
