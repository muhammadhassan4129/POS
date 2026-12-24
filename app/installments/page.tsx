"use client";

import { useState, useEffect } from "react";
import {
  getKhataStatement,
  getInstallmentsData,
  addCustomer,
  recordCustomerPayment,
  deleteCustomer,
  getInvoiceByNumber,
} from "@/app/actions/installments";
import {
  Download,
  CreditCard,
  UserPlus,
  Phone,
  CheckCircle,
  DollarSign,
  Trash2,
  History,
  Wallet,
  ShoppingBag,
  User,
  Search,
  X,
  Users,
  TrendingUp,
  Calendar,
  FileText,
  PlusCircle,
  Sparkles,
  MessageSquare,
} from "lucide-react";

export default function InstallmentsPage() {
  const [exporting, setExporting] = useState(false);
  async function exportKhata(id: string) {
    if (exporting) return;
    setExporting(true);
    try {
      const { customer, store } = await getKhataStatement(id);
      const url = URL.createObjectURL(khataPdf(customer, store));
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "Khata-" +
        customer.name.replace(/[^a-zA-Z0-9_-]+/g, "-") +
        "-" +
        day(Date.now()).replaceAll(" ", "-") +
        ".pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error: any) {
      alert(error.message || "Unable to export khata.");
    } finally {
      setExporting(false);
    }
  }
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    fname: "",
    village: "",
    reference: "",
    phone: "",
    cnic: "",
  });

  // Invoice Search States
  const [invoiceQuery, setInvoiceQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await getInstallmentsData();
        setCustomers(data.customers || []);
        if (
          data.customers &&
          data.customers.length > 0 &&
          !selectedCustomerId
        ) {
          setSelectedCustomerId(data.customers[0].id);
        }
      } catch (error) {
        console.error("Failed to load installments:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [refreshKey]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  // Filter customers
  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone?.includes(searchTerm) ||
      c.village?.toLowerCase().includes(searchTerm.toLowerCase());
    const customerDue = (c.installments || []).reduce(
      (sum: number, inst: any) => sum + (inst.remainingAmount || 0),
      0,
    );
    const displayDue = c.totalDue ?? customerDue;
    const matchesStatus =
      filterStatus === "all"
        ? true
        : filterStatus === "hasDue"
          ? displayDue > 0
          : filterStatus === "cleared"
            ? displayDue === 0
            : true;
    return matchesSearch && matchesStatus;
  });

  const totalUdhaar = customers.reduce((sum: number, customer: any) => {
    const customerDue = (customer.installments || []).reduce(
      (instSum: number, inst: any) => instSum + (inst.remainingAmount || 0),
      0,
    );
    return sum + (customer.totalDue ?? customerDue);
  }, 0);

  const totalCustomers = customers.length;
  const activeDueCustomers = customers.filter((c) => {
    const due = (c.installments || []).reduce(
      (s: number, inst: any) => s + (inst.remainingAmount || 0),
      0,
    );
    return (c.totalDue ?? due) > 0;
  }).length;

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const formDataObj = new FormData();
    formDataObj.append("name", formData.name);
    formDataObj.append("fname", formData.fname || "");
    formDataObj.append("village", formData.village || "");
    formDataObj.append("reference", formData.reference || "");
    formDataObj.append("phone", formData.phone || "");
    formDataObj.append("cnic", formData.cnic || "");

    await addCustomer(formDataObj);
    setRefreshKey((prev) => prev + 1);
    setIsModalOpen(false);
    setFormData({
      name: "",
      fname: "",
      village: "",
      reference: "",
      phone: "",
      cnic: "",
    });
  };

  // Fixed Delete Customer Handler
  const handleDeleteCustomer = async (customerId: string) => {
    if (
      confirm(
        "Kya aap waqai is customer aur iska poora khata delete karna chahte hain?",
      )
    ) {
      const data = new FormData();
      data.append("id", customerId);
      await deleteCustomer(data);
      setSelectedCustomerId(null);
      setRefreshKey((prev) => prev + 1);
    }
  };

  const handleKhataPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formElement = e.currentTarget;
    const formData = new FormData(formElement);

    await recordCustomerPayment(formData);
    formElement.reset();
    setRefreshKey((prev) => prev + 1);
  };

  const handleSearchInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceQuery.trim()) return;

    setSearchLoading(true);
    setSearchError(null);

    try {
      const sanitizedQuery = invoiceQuery.replace("#", "").trim();
      const res = await getInvoiceByNumber(sanitizedQuery);

      if (res.success && res.sale) {
        const sale = res.sale;
        const customerId = sale.customer?.id;

        if (customerId) {
          setSelectedCustomerId(customerId);
          setInvoiceQuery("");
        } else {
          setSearchError("This invoice is not linked to any customer account.");
        }
      } else {
        setSearchError(res.message || "Invoice not found.");
      }
    } catch (err) {
      console.error(err);
      setSearchError("Error searching invoice.");
    } finally {
      setSearchLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-200 border-t-indigo-600"></div>
          <p className="text-sm text-slate-500 font-medium">
            Loading khata data...
          </p>
        </div>
      </div>
    );
  }

  const allCustomerPayments = selectedCustomer
    ? paymentHistory(selectedCustomer).reverse()
    : [];

  const customerTotalDue = selectedCustomer
    ? (selectedCustomer.totalDue ??
      (selectedCustomer.installments || []).reduce(
        (s: number, i: any) => s + (i.remainingAmount || 0),
        0,
      ))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6 space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl shadow-lg shadow-indigo-200/50">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              Customer Khata & Shopping Ledger
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Centralized account management with tabular shopping history and
              payment records
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <form
              onSubmit={handleSearchInvoice}
              className="flex items-center gap-2 bg-white rounded-xl px-3 py-1.5 shadow-sm border border-slate-200/60 flex-1 lg:flex-none"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={invoiceQuery}
                onChange={(e) => setInvoiceQuery(e.target.value)}
                placeholder="Search Invoice #"
                className="flex-1 lg:w-36 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none font-mono"
              />
              <button
                type="submit"
                disabled={searchLoading}
                className="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1 rounded-lg text-xs font-semibold transition-all disabled:opacity-50 whitespace-nowrap"
              >
                {searchLoading ? "..." : "Find"}
              </button>
            </form>

            <div className="bg-white rounded-xl px-4 py-2.5 shadow-sm border border-slate-200/60 flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-[10px] text-slate-500 uppercase font-bold">
                  Total Outstanding
                </p>
                <p className="text-lg font-bold text-amber-600 font-mono">
                  Rs. {totalUdhaar.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {searchError && (
          <div className="mt-3 bg-rose-50 border border-rose-200 text-rose-600 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
            <X className="w-4 h-4" />
            {searchError}
            <button
              onClick={() => setSearchError(null)}
              className="ml-auto text-rose-400 hover:text-rose-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Customers",
            value: totalCustomers,
            icon: Users,
            color: "indigo",
          },
          {
            label: "Active Due",
            value: activeDueCustomers,
            icon: TrendingUp,
            color: "amber",
          },
          {
            label: "Cleared Accounts",
            value: totalCustomers - activeDueCustomers,
            icon: CheckCircle,
            color: "emerald",
          },
          {
            label: "Total Outstanding",
            value: `Rs. ${totalUdhaar.toLocaleString()}`,
            icon: CreditCard,
            color: "rose",
          },
        ].map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-xl p-4 shadow-sm border border-slate-200/60 hover:shadow-lg transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className={`text-xl font-bold text-${stat.color}-600 mt-1`}>
                  {stat.value}
                </p>
              </div>
              <div
                className={`p-2.5 bg-${stat.color}-50 rounded-xl text-${stat.color}-600`}
              >
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Customer List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
            <div className="p-4 border-b border-slate-200/60 bg-slate-50/80">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  Customer List
                </h3>
                <span className="text-xs font-normal text-slate-400 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                  {customers.length}
                </span>
              </div>

              <div className="flex gap-2 mt-3">
                <div className="flex-1 relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, phone, village..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-200/60 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-white border border-slate-200/60 rounded-lg px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-400"
                >
                  <option value="all">All</option>
                  <option value="hasDue">Has Due</option>
                  <option value="cleared">Cleared</option>
                </select>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-lg shadow-indigo-200/50 transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[450px] overflow-y-auto">
              {filteredCustomers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-500">
                    No customers found
                  </p>
                </div>
              ) : (
                filteredCustomers.map((customer: any) => {
                  const customerDue = (customer.installments || []).reduce(
                    (sum: number, inst: any) =>
                      sum + (inst.remainingAmount || 0),
                    0,
                  );
                  const displayDue = customer.totalDue ?? customerDue;
                  const isSelected = selectedCustomerId === customer.id;

                  return (
                    <button
                      key={customer.id}
                      onClick={() => setSelectedCustomerId(customer.id)}
                      className={`w-full text-left p-3.5 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50 border-l-4 border-l-indigo-500"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <p
                            className={`font-semibold text-sm truncate ${isSelected ? "text-indigo-700" : "text-slate-800"}`}
                          >
                            {customer.name}{" "}
                            {customer.fname ? (
                              <span className="text-xs text-slate-400 font-normal">
                                s/o {customer.fname}
                              </span>
                            ) : (
                              ""
                            )}
                          </p>
                          {customer.village && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              Village: {customer.village}
                            </p>
                          )}
                          {customer.phone && (
                            <p className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {customer.phone}
                            </p>
                          )}
                        </div>
                        <div className="text-right whitespace-nowrap">
                          <p className="text-[10px] text-slate-400">
                            Total Due
                          </p>
                          <p
                            className={`font-mono font-semibold text-sm ${
                              displayDue > 0
                                ? "text-amber-600"
                                : "text-emerald-600"
                            }`}
                          >
                            Rs. {displayDue.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Selected Customer Table View & Details */}
        <div className="lg:col-span-8">
          {!selectedCustomer ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-12 text-center">
              <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-slate-600">
                Select a customer
              </p>
              <p className="text-sm text-slate-400">
                Choose a customer from the list to view their complete ledger
                table
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Customer Info & Top Summary Banner */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">
                      {selectedCustomer.name}
                    </h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-600">
                      {selectedCustomer.fname && (
                        <span>
                          <b>Father:</b> {selectedCustomer.fname}
                        </span>
                      )}
                      {selectedCustomer.village && (
                        <span>
                          <b>Village:</b> {selectedCustomer.village}
                        </span>
                      )}
                      {selectedCustomer.reference && (
                        <span>
                          <b>Ref:</b>{" "}
                          <span className="text-indigo-600 font-semibold">
                            {selectedCustomer.reference}
                          </span>
                        </span>
                      )}
                      {selectedCustomer.phone && (
                        <span className="font-mono">
                          <b>Phone:</b> {selectedCustomer.phone}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => exportKhata(selectedCustomer.id)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      {exporting ? "Preparing…" : "Export PDF"}
                    </button>
                    <button
                      onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                      title="Delete Customer Khata"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-amber-100/50 rounded-xl border border-amber-200/60">
                  <div>
                    <p className="text-[11px] text-amber-800 uppercase font-bold tracking-wider">
                      Overall Remaining Dues (Khata Balance)
                    </p>
                    <p className="text-2xl font-bold text-amber-600 font-mono mt-0.5">
                      Rs. {customerTotalDue.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs bg-white px-3 py-1.5 rounded-lg border border-amber-200 text-amber-800 font-semibold shadow-sm">
                    {(selectedCustomer.installments || []).length} Shopping
                    Bills Recorded
                  </span>
                </div>
              </div>

              {/* CENTRALIZED PAYMENT & MESSAGE BOX */}
              {customerTotalDue > 0 && (
                <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-2xl p-5 shadow-xl text-white space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-indigo-500/30 rounded-lg">
                      <DollarSign className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">
                        Receive Khata Payment & Add Message
                      </h4>
                      <p className="text-xs text-slate-300">
                        Payment will be adjusted automatically across overall
                        balance with custom note
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleKhataPayment}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1"
                  >
                    <input
                      type="hidden"
                      name="customerId"
                      value={selectedCustomer.id}
                    />

                    <div className="sm:col-span-4">
                      <input
                        type="number"
                        step="1"
                        name="amount"
                        required
                        placeholder="Enter Amount (Rs.)"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 font-mono"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <div className="relative">
                        <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          name="notes"
                          placeholder="Message / Details (e.g. Cash received by shopkeeper)"
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-all shadow-lg flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" /> Save
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TABLE VIEW FOR SHOPPING HISTORY WITH ADVANCE COLUMN */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden space-y-3">
                <div className="p-4 border-b border-slate-200/60 bg-slate-50/80 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    Shopping History Table
                  </h4>
                  <span className="text-xs text-slate-400 bg-white px-2.5 py-0.5 rounded-full font-mono border border-slate-200">
                    {(selectedCustomer.installments || []).length} bills
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-600 border-b border-slate-200/60 font-semibold uppercase text-[10px] tracking-wider">
                        <th className="p-3">Invoice #</th>
                        <th className="p-3">Shopping Date</th>
                        <th className="p-3">Items Purchased</th>
                        <th className="p-3 text-right">Discount</th>
                        <th className="p-3 text-right">Advance Paid</th>
                        <th className="p-3 text-right">Bill Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {!selectedCustomer.installments ||
                      selectedCustomer.installments.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="text-center py-8 text-slate-400 italic"
                          >
                            No shopping records found for this customer
                          </td>
                        </tr>
                      ) : (
                        selectedCustomer.installments.map((inst: any) => {
                          const saleItems = inst.sale?.items || [];
                          const netAmount = inst.totalAmount || 0;
                          const advancePaid =
                            inst.payments?.find(
                              (p: { notes: string | null }) =>
                                p.notes === "Advance Paid at POS Checkout",
                            )?.amountPaid ?? 0;
                          const discount = inst.sale?.discountAmount ?? 0;
                          const dateStr = inst.createdAt
                            ? new Date(inst.createdAt).toLocaleDateString(
                                "en-GB",
                              )
                            : "N/A";

                          return (
                            <tr
                              key={inst.id}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="p-3 font-mono font-bold text-indigo-600">
                                #{inst.sale?.invoiceNo || "N/A"}
                              </td>
                              <td className="p-3 font-mono text-slate-600 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                {dateStr}
                              </td>
                              <td className="p-3">
                                <div className="space-y-1 max-w-xs">
                                  {saleItems.length === 0 &&
                                    inst.sale?.returns?.length > 0 && (
                                      <span className="text-rose-600">
                                        Fully returned
                                      </span>
                                    )}
                                  {saleItems.map((item: any, idx: number) => {
                                    const qty = item.quantity ?? item.qty ?? 1;
                                    const name =
                                      item.productName ||
                                      item.product?.name ||
                                      item.name ||
                                      "Product";
                                    return (
                                      <div
                                        key={idx}
                                        className="text-slate-700 truncate"
                                      >
                                        <span className="font-mono font-bold text-indigo-600 mr-1.5">
                                          x{qty}
                                        </span>
                                        {name}
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="p-3 text-right font-mono font-semibold text-rose-600 whitespace-nowrap">
                                {discount > 0
                                  ? `-Rs. ${discount.toLocaleString()}`
                                  : "—"}
                              </td>
                              <td className="p-3 text-right font-mono font-semibold text-emerald-600">
                                {advancePaid > 0 ? (
                                  `Rs. ${advancePaid.toLocaleString()}`
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                              <td className="p-3 text-right font-mono font-bold text-slate-800">
                                Rs. {netAmount.toLocaleString()}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Overall Payment & Message Log Table / List */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-600" />
                  Overall Payment & Message History
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {allCustomerPayments.length === 0 ? (
                    <p className="text-slate-400 text-xs italic py-2">
                      No payment transactions recorded yet
                    </p>
                  ) : (
                    allCustomerPayments.map((pmt: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-slate-50 border border-slate-200/60 p-3 rounded-xl flex justify-between items-center text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-600 font-mono font-bold text-sm">
                              {pmt.adjustment ? "Khata reduced by " : "+ "}Rs.{" "}
                              {fmt(pmt.value)}
                            </span>
                          </div>
                          {pmt.message && (
                            <p className="text-xs text-slate-600 mt-1 flex items-center gap-1 font-medium">
                              <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />{" "}
                              {pmt.message}
                            </p>
                          )}
                        </div>
                        <span className="text-slate-400 text-[11px] font-mono">
                          {day(pmt.time) + " · " + clock(pmt.time)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ====== ADD CUSTOMER MODAL ====== */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl border border-slate-200/60 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-200/60 pb-4">
              <div>
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <div className="p-1.5 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg shadow-lg">
                    <UserPlus className="w-4 h-4 text-white" />
                  </div>
                  Register New Customer
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  placeholder="e.g. Tariq Mehmood"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-indigo-400"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Father's Name (Walid ka Naam)
                </label>
                <input
                  type="text"
                  value={formData.fname}
                  onChange={(e) =>
                    setFormData({ ...formData, fname: e.target.value })
                  }
                  placeholder="e.g. Muhammad Akram"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Village / Area (Gaoon / Ilaka)
                </label>
                <input
                  type="text"
                  value={formData.village}
                  onChange={(e) =>
                    setFormData({ ...formData, village: e.target.value })
                  }
                  placeholder="e.g. Chak No. 42"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reference (Reference Shakhs)
                </label>
                <input
                  type="text"
                  value={formData.reference}
                  onChange={(e) =>
                    setFormData({ ...formData, reference: e.target.value })
                  }
                  placeholder="e.g. Uncle Name"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 md-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="0300-1234567"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 font-mono focus:outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  CNIC Number
                </label>
                <input
                  type="text"
                  value={formData.cnic}
                  onChange={(e) =>
                    setFormData({ ...formData, cnic: e.target.value })
                  }
                  placeholder="17301-XXXXXXX-X"
                  className="w-full bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 text-sm text-slate-800 font-mono focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-200/60">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 text-white font-semibold py-2.5 rounded-xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> Save Customer
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                >
                  Cancel: Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const advanceNote = "Advance Paid at POS Checkout";
const zone = "Asia/Karachi";
const day = (ms: number) =>
  new Date(ms).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: zone,
  });
const clock = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-GB", { hour12: false, timeZone: zone });
const paisa = (x: number) => Math.round(x * 100);
const fmt = (x: number) =>
  (x / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
const rs = (x: number) => "Rs. " + fmt(x);
function parseAdjustment(note: string) {
  return /^Return Adjustment: (INV-[^ ]+) \| Discount Rs\. ([\d.]+) \| (?:Extra Rs\. ([\d.]+) \| )?Refund Rs\. ([\d.]+) \| Cash Rs\. ([\d.]+)\s*([\s\S]*)$/.exec(
    note,
  );
}
function paymentHistory(c: any) {
  const rows: any[] = [];
  const groups = new Map<string, any>();
  for (const bill of c.installments)
    for (const p of bill.payments) {
      const note = p.notes || "";
      const parsed = parseAdjustment(note);
      const time = +new Date(p.paymentDate);
      const key = time + "|" + note;
      const group = parsed && groups.get(key);
      if (group) {
        group.value += paisa(p.amountPaid);
        continue;
      }
      const adjustment = note.startsWith("Return Adjustment:");
      const advance = note === advanceNote;
      const message = parsed
        ? [
            "Return adjustment",
            parsed[6],
            Number(parsed[5])
              ? "Cash refunded " + rs(paisa(Number(parsed[5])))
              : "",
          ]
            .filter(Boolean)
            .join(" · ")
        : adjustment
          ? note.replace(/INV-\d+\s*\|?\s*/g, "")
          : note;
      const row = {
        time,
        value: paisa(p.amountPaid),
        message,
        advance,
        adjustment,
        parsed,
      };
      rows.push(row);
      if (parsed) groups.set(key, row);
    }
  return rows.sort((a, b) => a.time - b.time);
}

type Entry = {
  time: number;
  title: string;
  lines: string[];
  debit: number;
  credit: number;
  balance: number;
  rank: number;
};
function statement(c: any) {
  const history = paymentHistory(c);
  for (const sale of c.sales || [])
    for (const ret of sale.returns) {
      const match = history.find(
        (h) =>
          h.parsed?.[1] === sale.invoiceNo &&
          h.time === +new Date(ret.createdAt),
      );
      if (match)
        match.items = ret.items.map((i: any) => i.product.name + " × " + i.qty);
    }
  const rows: Entry[] = [];
  let advances = 0,
    payments = 0,
    returns = 0,
    purchases = 0;
  for (const bill of c.installments) {
    const s = bill.sale;
    const quantities = new Map<string, number>();
    const add = (item: any) =>
      quantities.set(
        item.product.name,
        (quantities.get(item.product.name) || 0) + item.qty,
      );
    s.items.forEach(add);
    let net = paisa(s.netTotal),
      discount = paisa(s.discountAmount);
    for (const ret of s.returns) {
      const event = history.find(
        (h) =>
          h.parsed?.[1] === s.invoiceNo && h.time === +new Date(ret.createdAt),
      );
      if (!event || !event.parsed)
        throw Error(
          "Incomplete return history on " +
            s.invoiceNo +
            ". Check the bill before exporting.",
        );
      const extra = paisa(Number(event.parsed[3] || 0));
      net += paisa(ret.refundAmount) - extra;
      discount += paisa(Number(event.parsed[2])) + extra;
      ret.items.forEach(add);
      event.items = ret.items.map((i: any) => i.product.name + " × " + i.qty);
    }
    const items = s.returns.length
      ? Array.from(
          quantities,
          ([name, n]) => name + " × " + Number(n.toFixed(6)),
        )
      : s.items.map(
          (i: any) =>
            i.product.name + " × " + i.qty + " @ " + rs(paisa(i.unitPrice)),
        );
    const advance = bill.payments
      .filter((p: any) => p.notes === advanceNote)
      .reduce((a: number, p: any) => a + paisa(p.amountPaid), 0);
    const lines = [
      ...items,
      "Subtotal " + rs(net + discount) + "   ·   Discount " + rs(discount),
      "Advance " + rs(advance) + "   ·   Bill due " + rs(net - advance),
    ];
    rows.push({
      time: +new Date(s.createdAt),
      title: "Purchase  /  " + s.invoiceNo,
      lines,
      debit: net,
      credit: advance,
      balance: 0,
      rank: 0,
    });
    purchases += net;
    advances += advance;
  }
  for (const h of history) {
    if (h.advance) continue;
    if (h.adjustment) returns += h.value;
    else payments += h.value;
    rows.push({
      time: h.time,
      title: h.adjustment ? "Return adjustment" : "Payment received",
      lines: [
        ...(h.items || []),
        h.message === "Return adjustment" ? "" : h.message,
      ].filter(Boolean),
      debit: 0,
      credit: h.value,
      balance: 0,
      rank: 1,
    });
  }
  rows.sort((a, b) => a.time - b.time || a.rank - b.rank);
  let balance = 0;
  for (const row of rows) {
    if (!Number.isFinite(row.time))
      throw Error("A transaction date is missing.");
    balance += row.debit - row.credit;
    row.balance = balance;
  }
  const due = paisa(c.totalDue);
  if (
    balance !== due ||
    due !==
      c.installments.reduce(
        (a: number, b: any) => a + paisa(b.remainingAmount),
        0,
      )
  )
    throw Error(
      "History shows " +
        rs(balance) +
        " and the saved balance is " +
        rs(due) +
        ". Check the payments and bill balances before exporting.",
    );
  return { rows, purchases, advances, payments, returns, due };
}

// A4 page images preserve the browser's fonts and Urdu shaping without a PDF dependency.
function makePdf(images: string[]) {
  const parts: BlobPart[] = [];
  const offsets: number[] = [0];
  let size = 0;
  function write(s: string) {
    parts.push(s);
    size += s.length;
  }
  function obj(id: number, s: string) {
    offsets[id] = size;
    write(id + " 0 obj\n" + s + "\n");
  }
  write("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  obj(
    2,
    "<< /Type /Pages /Count " +
      images.length +
      " /Kids [" +
      images.map((_, i) => 3 + i * 3 + " 0 R").join(" ") +
      "] >>\nendobj",
  );
  images.forEach((image, i) => {
    const n = 3 + i * 3;
    const data = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
    obj(
      n,
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Img " +
        (n + 1) +
        " 0 R >> >> /Contents " +
        (n + 2) +
        " 0 R >>\nendobj",
    );
    obj(
      n + 1,
      "<< /Type /XObject /Subtype /Image /Width 1785 /Height 2526 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        data.length +
        " >>\nstream",
    );
    parts.push(data.buffer);
    size += data.length;
    write("\nendstream\nendobj\n");
    const cmd = "q 595 0 0 842 0 0 cm /Img Do Q\n";
    obj(
      n + 2,
      "<< /Length " + cmd.length + " >>\nstream\n" + cmd + "endstream\nendobj",
    );
  });
  const start = size;
  write("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  offsets
    .slice(1)
    .forEach((n) => write(String(n).padStart(10, "0") + " 00000 n \n"));
  write(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      start +
      "\n%%EOF\n",
  );
  return new Blob(parts, { type: "application/pdf" });
}

function khataPdf(c: any, store: string, now = Date.now()) {
  const s = statement(c);
  const canvas = document.createElement("canvas");
  canvas.width = 1785;
  canvas.height = 2526;
  const g = canvas.getContext("2d")!;
  g.scale(3, 3);
  const navy = "#17264b",
    teal = "#007763",
    muted = "#52647a",
    blue = "#4740bc";
  const pages: string[] = [];
  let y = 0;
  function rect(x: number, t: number, w: number, h: number, color: string) {
    g.fillStyle = color;
    g.fillRect(x, t, w, h);
  }
  function text(
    t: string,
    x: number,
    b: number,
    size = 10,
    color = navy,
    bold = false,
    right = false,
    width = 520,
  ) {
    g.font = (bold ? "bold " : "") + size + "px Arial, sans-serif";
    g.fillStyle = color;
    g.textAlign = right ? "right" : "left";
    g.fillText(t, x, b, width);
  }
  function wrap(t: string) {
    g.font = "9px Arial, sans-serif";
    const out: string[] = [];
    let line = "";
    for (const word of t.split(/\s+/)) {
      if (g.measureText(line + " " + word).width > 202 && line) {
        out.push(line);
        line = "";
      }
      if (line) line += " ";
      for (const ch of word) {
        if (g.measureText(line + ch).width > 202) {
          out.push(line);
          line = "";
        }
        line += ch;
      }
    }
    if (line) out.push(line);
    return out;
  }
  function begin() {
    rect(0, 0, 595, 842, "#ffffff");
    rect(0, 0, 595, 5, blue);
    text(store, 32, 32, 13, blue, true, false, 260);
    text("KHATA STATEMENT    /    PKR", 563, 32, 9, muted, true, true);
    text(c.name, 32, 65, 21, navy, true, false, 300);
    text("OUTSTANDING BALANCE", 563, 53, 8, muted, true, true);
    text(rs(s.due), 563, 74, 17, teal, true, true, 190);
    text(
      [c.fname && "Father: " + c.fname, c.village, c.phone]
        .filter(Boolean)
        .join("   /   "),
      32,
      83,
      9,
      muted,
      false,
      false,
      325,
    );
    y = 100;
    if (!pages.length) {
      rect(32, y, 531, 54, "#f0f3fb");
      const vals = [s.purchases, s.advances, s.payments, s.returns];
      ["NET PURCHASES", "ADVANCES", "LATER PAYMENTS", "RETURN CREDITS"].forEach(
        (label, i) => {
          text(label, 43 + i * 132, y + 18, 8, muted, true);
          text(
            rs(vals[i]),
            43 + i * 132,
            y + 38,
            12,
            i ? teal : navy,
            true,
            false,
            112,
          );
        },
      );
      y += 72;
    }
    rect(32, y, 531, 25, navy);
    ["DATE / PKT", "TRANSACTION", "BILL", "CREDIT", "BALANCE"].forEach((t, i) =>
      text(t, [39, 116, 398, 471, 555][i], y + 16, 8, "white", true, i > 1),
    );
    y += 25;
  }
  function finish() {
    rect(32, 796, 531, 1, "#d6deed");
    text(
      "Generated " +
        day(now) +
        "  " +
        clock(now) +
        " PKT    /    All recorded khata activity",
      32,
      812,
      8,
      muted,
    );
    text("Page " + (pages.length + 1), 563, 812, 9, navy, true, true);
    pages.push(canvas.toDataURL("image/jpeg", 0.94).split(",")[1]);
  }
  begin();
  s.rows.forEach((r, index) => {
    const lines = r.lines.flatMap(wrap);
    let first = true;
    do {
      if (y + 32 + 12 * Math.min(lines.length, 48) > 778) {
        finish();
        begin();
      }
      const chunk = lines.splice(0, Math.floor((778 - y - 32) / 12));
      const height = Math.max(42, 32 + 12 * chunk.length);
      rect(32, y, 531, height, index % 2 ? "#f6f8fc" : "white");
      text(day(r.time), 39, y + 17, 9, navy, true);
      text(clock(r.time), 39, y + 30, 8, muted);
      text(
        r.title + (first ? "" : " (continued)"),
        116,
        y + 17,
        10,
        r.rank ? teal : blue,
        true,
        false,
        202,
      );
      chunk.forEach((line, i) =>
        text(line, 116, y + 31 + 12 * i, 9, muted, false, false, 202),
      );
      if (first) {
        text(
          r.debit ? fmt(r.debit) : "—",
          398,
          y + 18,
          10,
          navy,
          false,
          true,
          69,
        );
        text(
          r.credit ? fmt(r.credit) : "—",
          471,
          y + 18,
          10,
          teal,
          true,
          true,
          68,
        );
        text(fmt(r.balance), 555, y + 18, 10, navy, true, true, 78);
      }
      y += height;
      first = false;
    } while (lines.length);
  });
  if (y + 46 > 788) {
    finish();
    begin();
  }
  rect(32, y, 531, 34, "#def5ef");
  text("Closing balance", 40, y + 21, 11, teal, true);
  text(rs(s.due), 555, y + 21, 12, teal, true, true);
  finish();
  return makePdf(pages);
}
