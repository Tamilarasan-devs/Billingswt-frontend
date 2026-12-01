import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Users, Phone, Mail, CreditCard, RotateCcw,
  Printer, Edit3, X, AlertTriangle, ShieldAlert, Wallet
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getCustomer, getCustomerLedger, getCustomerStatement,
  recordCustomerPayment, allocateCustomerAdvance, reverseCustomerPayment,
  adjustCustomerOpeningBalance
} from '../services/customerService';
import StatementModal from '../components/StatementModal';

const CustomerDetail = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'open' | 'invoices' | 'payments'
  const [ledgerStartDate, setLedgerStartDate] = useState('');
  const [ledgerEndDate, setLedgerEndDate] = useState('');

  // Statement Modal
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [stmtStart, setStmtStart] = useState('');
  const [stmtEnd, setStmtEnd] = useState('');

  // Collect Payment Modal
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [autoAllocate, setAutoAllocate] = useState(false);
  const [allocMap, setAllocMap] = useState({});
  const [payIdempKey, setPayIdempKey] = useState('');

  // Allocate Existing Advance Modal
  const [allocatingPayment, setAllocatingPayment] = useState(null);
  const [advAllocMap, setAdvAllocMap] = useState({});

  // Reverse Payment Modal
  const [reversingPayment, setReversingPayment] = useState(null);
  const [reverseReason, setReverseReason] = useState('');

  // Opening Balance Adjustment Modal
  const [isOpenBalModalOpen, setIsOpenBalModalOpen] = useState(false);
  const [newOpeningBalance, setNewOpeningBalance] = useState(0);
  const [openBalReason, setOpenBalReason] = useState('');

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => getCustomer(id)
  });

  const { data: ledgerData, isLoading: isLedgerLoading } = useQuery({
    queryKey: ['customer-ledger', id, ledgerStartDate, ledgerEndDate],
    queryFn: () => getCustomerLedger(id, { startDate: ledgerStartDate, endDate: ledgerEndDate })
  });

  const { data: statementData, isLoading: isStmtLoading } = useQuery({
    queryKey: ['customer-statement', id, stmtStart, stmtEnd],
    queryFn: () => getCustomerStatement(id, { startDate: stmtStart, endDate: stmtEnd }),
    enabled: isStatementOpen
  });

  const customer = detailData?.data?.customer;
  const metrics = detailData?.data?.metrics || {};
  const invoices = detailData?.data?.invoices || [];
  const outstandingInvoices = detailData?.data?.outstandingInvoices || [];
  const payments = detailData?.data?.payments || [];
  const ledger = ledgerData?.data?.ledger || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries(['customer', id]);
    queryClient.invalidateQueries(['customer-ledger', id]);
    queryClient.invalidateQueries(['customers']);
    queryClient.invalidateQueries(['invoices']);
    queryClient.invalidateQueries(['dashboardStats']);
  };

  const payMutation = useMutation({
    mutationFn: recordCustomerPayment,
    onSuccess: () => {
      toast.success('Customer payment collected and Khata updated');
      invalidateAll();
      setIsPayModalOpen(false);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to record customer payment');
    }
  });

  const allocateAdvanceMutation = useMutation({
    mutationFn: ({ paymentId, allocations }) => allocateCustomerAdvance(paymentId, allocations),
    onSuccess: () => {
      toast.success('Advance successfully allocated to invoices');
      invalidateAll();
      setAllocatingPayment(null);
      setAdvAllocMap({});
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to allocate advance');
    }
  });

  const reverseMutation = useMutation({
    mutationFn: ({ paymentId, reason }) => reverseCustomerPayment(paymentId, reason),
    onSuccess: () => {
      toast.success('Payment reversed and Khata balances recalculated');
      invalidateAll();
      setReversingPayment(null);
      setReverseReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to reverse payment');
    }
  });

  const openBalMutation = useMutation({
    mutationFn: (payload) => adjustCustomerOpeningBalance(id, payload),
    onSuccess: () => {
      toast.success('Opening balance adjusted');
      invalidateAll();
      setIsOpenBalModalOpen(false);
      setOpenBalReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to adjust opening balance');
    }
  });

  const openPayModal = (prefillInvoice = null) => {
    setPayIdempKey(`cpay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setPayMethod('Cash');
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayRef('');
    setPayNotes('');
    setAutoAllocate(false);

    if (prefillInvoice) {
      const due = String(parseFloat(prefillInvoice.outstandingAmount || 0).toFixed(2));
      setPayAmount(due);
      setAllocMap({ [prefillInvoice.id]: due });
    } else {
      const totalDue = parseFloat(metrics.outstandingBalance || 0);
      setPayAmount(totalDue > 0 ? totalDue.toFixed(2) : '');
      setAllocMap({});
    }
    setIsPayModalOpen(true);
  };

  const totalAllocatedInModal = Object.values(allocMap).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
  const payAmountNum = parseFloat(payAmount || 0);
  const unallocatedAdvanceInModal = Math.max(0, Number((payAmountNum - totalAllocatedInModal).toFixed(2)));

  const handleAutoFillAllocations = () => {
    let remaining = payAmountNum;
    const nextMap = {};
    // FIFO oldest first
    const sortedOpen = [...outstandingInvoices].sort((a, b) => new Date(a.invoiceDate) - new Date(b.invoiceDate));
    for (const inv of sortedOpen) {
      if (remaining <= 0) break;
      const due = parseFloat(inv.outstandingAmount || 0);
      const take = Math.min(remaining, due);
      if (take > 0) {
        nextMap[inv.id] = take.toFixed(2);
        remaining = Number((remaining - take).toFixed(2));
      }
    }
    setAllocMap(nextMap);
    setAutoAllocate(false);
  };

  const handlePaySubmit = (e) => {
    e.preventDefault();
    if (payAmountNum <= 0) {
      toast.error('Payment amount must be greater than zero');
      return;
    }
    if (!autoAllocate && totalAllocatedInModal > payAmountNum + 0.001) {
      toast.error('Allocated total cannot exceed payment amount');
      return;
    }

    const allocations = autoAllocate
      ? []
      : Object.entries(allocMap)
          .filter(([_, val]) => parseFloat(val) > 0)
          .map(([invoiceId, val]) => ({
            invoiceId,
            amount: Number(parseFloat(val).toFixed(2))
          }));

    payMutation.mutate({
      customerId: id,
      amount: payAmountNum,
      paymentDate: payDate,
      paymentMethod: payMethod,
      transactionReference: payRef,
      notes: payNotes,
      idempotencyKey: payIdempKey,
      autoAllocate,
      allocations
    });
  };

  if (isLoading) return <div className="p-12 text-center text-slate-400">Loading Customer Khata...</div>;

  if (!customer) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-slate-600 font-semibold">Customer not found.</p>
        <Link to="/customers" className="text-brand-600 font-bold text-sm hover:underline">← Back to Customers</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-start gap-3">
          <Link to="/customers" className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 mt-0.5">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{customer.customerName}</h1>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                customer.creditStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                customer.creditStatus === 'ON_HOLD' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                Credit: {customer.creditStatus || 'ACTIVE'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span className="inline-flex items-center gap-1 font-mono"><Phone className="w-3.5 h-3.5" /> {customer.mobileNumber}</span>
              {customer.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {customer.email}</span>}
              {metrics.creditLimit !== null && metrics.creditLimit !== undefined && (
                <span className="inline-flex items-center gap-1 font-semibold text-brand-600">
                  <ShieldAlert className="w-3.5 h-3.5" /> Credit Limit: ₹{Number(metrics.creditLimit).toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setNewOpeningBalance(metrics.openingBalance || 0);
              setIsOpenBalModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold"
          >
            <Edit3 className="w-3.5 h-3.5" /> Opening Balance
          </button>
          <button
            onClick={() => setIsStatementOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Statement
          </button>
          <button
            onClick={() => openPayModal(null)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-brand-600/20"
          >
            <Wallet className="w-4 h-4" /> Collect Payment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Opening Balance</div>
          <div className="text-xl font-extrabold text-slate-800 mt-1 font-mono">
            ₹{Number(metrics.openingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Total Purchases</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
            ₹{Number(metrics.totalPurchases || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{metrics.totalInvoices || 0} active bills</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Total Paid</div>
          <div className="text-xl font-extrabold text-emerald-600 mt-1 font-mono">
            ₹{Number(metrics.totalPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          {metrics.lastPaymentDate && (
            <div className="text-xs text-slate-400 mt-0.5">Last: {new Date(metrics.lastPaymentDate).toLocaleDateString()}</div>
          )}
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Advance Credit</div>
          <div className="text-xl font-extrabold text-gold-700 mt-1 font-mono">
            ₹{Number(metrics.unallocatedAdvance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-rose-200 bg-rose-50/30 shadow-sm col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold text-rose-500 uppercase">Outstanding Due</div>
          <div className={`text-2xl font-black mt-1 font-mono ${Number(metrics.outstandingBalance) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            ₹{Number(metrics.outstandingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Tabs Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/50">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ledger', label: 'Khata Ledger' },
              { id: 'open', label: `Outstanding Bills (${outstandingInvoices.length})` },
              { id: 'invoices', label: `Invoice History (${invoices.length})` },
              { id: 'payments', label: `Payment History (${payments.length})` }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === t.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'ledger' && (
            <div className="flex items-center gap-2 text-xs">
              <input type="date" value={ledgerStartDate} onChange={(e) => setLedgerStartDate(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-200" />
              <span className="text-slate-400">to</span>
              <input type="date" value={ledgerEndDate} onChange={(e) => setLedgerEndDate(e.target.value)} className="px-2 py-1 rounded-lg border border-slate-200" />
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'ledger' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Txn #</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Debit / Due + (₹)</th>
                  <th className="py-3 px-4 text-right">Credit / Paid - (₹)</th>
                  <th className="py-3 px-4 text-right">Running Balance (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLedgerLoading ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">Loading Khata ledger...</td></tr>
                ) : ledger.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">No ledger transactions recorded.</td></tr>
                ) : (
                  ledger.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">{row.transactionNumber}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{row.type}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{row.description}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700">
                        {row.debit > 0 ? `₹${Number(row.debit).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                        {row.credit > 0 ? `₹${Number(row.credit).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ₹{Number(row.runningBalance).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'open' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total (₹)</th>
                  <th className="py-3 px-4 text-right">Paid (₹)</th>
                  <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstandingInvoices.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">No pending invoices for this customer!</td></tr>
                ) : (
                  outstandingInvoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-brand-700">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-slate-500">{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{parseFloat(inv.grandTotal).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{parseFloat(inv.paidAmount || 0).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">₹{parseFloat(inv.outstandingAmount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openPayModal(inv)}
                          className="px-3 py-1 bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white rounded-lg font-bold transition-colors"
                        >
                          Collect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'invoices' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Payment Status</th>
                  <th className="py-3 px-4 text-right">Total (₹)</th>
                  <th className="py-3 px-4 text-right">Paid (₹)</th>
                  <th className="py-3 px-4 text-right">Due (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-500">{new Date(inv.invoiceDate).toLocaleDateString('en-IN')}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        inv.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700' :
                        inv.paymentStatus === 'PARTIALLY_PAID' ? 'bg-amber-50 text-amber-700' :
                        inv.paymentStatus === 'CANCELLED' ? 'bg-slate-100 text-slate-500' :
                        'bg-rose-50 text-rose-700'
                      }`}>
                        {inv.paymentStatus || (inv.status === 'CANCELLED' ? 'CANCELLED' : 'PAID')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">₹{parseFloat(inv.grandTotal).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{parseFloat(inv.paidAmount || 0).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">₹{parseFloat(inv.outstandingAmount || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'payments' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Payment #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Method & Ref</th>
                  <th className="py-3 px-4">Invoice Allocations</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">No payments collected yet.</td></tr>
                ) : (
                  payments.map(pay => (
                    <tr key={pay.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{pay.paymentNumber}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(pay.paymentDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{pay.paymentMethod}</div>
                        {pay.transactionReference && <div className="text-[10px] font-mono text-slate-400">Ref: {pay.transactionReference}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {pay.allocations && pay.allocations.length > 0 && (
                          <div className="space-y-0.5">
                            {pay.allocations.map(a => (
                              <div key={a.id} className="text-[11px] font-mono text-slate-600">
                                {a.invoice?.invoiceNumber}: ₹{parseFloat(a.allocatedAmount).toFixed(2)}
                              </div>
                            ))}
                          </div>
                        )}
                        {parseFloat(pay.unallocatedAmount) > 0 && (
                          <div className="text-[11px] text-gold-700 font-semibold">
                            Unallocated Advance: ₹{parseFloat(pay.unallocatedAmount).toFixed(2)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">₹{parseFloat(pay.amount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-center">
                        {pay.status === 'REVERSED' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700" title={pay.reversalReason}>REVERSED</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">COMPLETED</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end gap-1.5">
                          {pay.status === 'COMPLETED' && parseFloat(pay.unallocatedAmount) > 0 && outstandingInvoices.length > 0 && (
                            <button
                              onClick={() => {
                                setAllocatingPayment(pay);
                                setAdvAllocMap({});
                              }}
                              className="px-2.5 py-1 rounded-lg bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-100 font-bold"
                            >
                              Apply Advance
                            </button>
                          )}
                          {pay.status === 'COMPLETED' && (
                            <button
                              onClick={() => setReversingPayment(pay)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                            >
                              <RotateCcw className="w-3 h-3" /> Reverse
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Collect Payment Modal */}
      {isPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Collect Customer Payment</h2>
              <button onClick={() => setIsPayModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handlePaySubmit} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Amount Received (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Date *</label>
                  <input type="date" required value={payDate} onChange={(e) => setPayDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Method *</label>
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Transaction Ref</label>
                  <input type="text" value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UPI / Cheque #" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              {outstandingInvoices.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase">Allocate Across Invoices (Optional)</label>
                    <button type="button" onClick={handleAutoFillAllocations} className="text-xs font-bold text-brand-600 hover:underline">
                      Auto-Fill Oldest First (FIFO)
                    </button>
                  </div>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-44 overflow-y-auto">
                    {outstandingInvoices.map(inv => (
                      <div key={inv.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-mono font-bold text-slate-800">{inv.invoiceNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            {new Date(inv.invoiceDate).toLocaleDateString('en-IN')} | Remaining Due: ₹{parseFloat(inv.outstandingAmount).toFixed(2)}
                          </div>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={parseFloat(inv.outstandingAmount)}
                          placeholder="0.00"
                          value={allocMap[inv.id] || ''}
                          onChange={(e) => setAllocMap({ ...allocMap, [inv.id]: e.target.value })}
                          className="w-28 text-right px-2 py-1 rounded-lg border border-slate-200 font-mono"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 px-1">
                    <span>Allocated: <strong className={totalAllocatedInModal > payAmountNum ? 'text-rose-600' : 'text-slate-800'}>₹{totalAllocatedInModal.toFixed(2)}</strong></span>
                    <span>Customer Advance Credit: <strong className="text-gold-700">₹{unallocatedAdvanceInModal.toFixed(2)}</strong></span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Notes</label>
                <textarea rows="2" value={payNotes} onChange={(e) => setPayNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsPayModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={payMutation.isPending} className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold">
                  {payMutation.isPending ? 'Collecting...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Apply Existing Unallocated Advance Modal */}
      {allocatingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-5 space-y-4">
            <h3 className="font-bold text-slate-900">
              Allocate Advance from {allocatingPayment.paymentNumber} (Available: ₹{parseFloat(allocatingPayment.unallocatedAmount).toFixed(2)})
            </h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {outstandingInvoices.map(inv => (
                <div key={inv.id} className="p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono font-bold text-slate-800">{inv.invoiceNumber}</div>
                    <div className="text-slate-500">Due: ₹{parseFloat(inv.outstandingAmount).toFixed(2)}</div>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={parseFloat(inv.outstandingAmount)}
                    placeholder="0.00"
                    value={advAllocMap[inv.id] || ''}
                    onChange={(e) => setAdvAllocMap({ ...advAllocMap, [inv.id]: e.target.value })}
                    className="w-28 text-right px-2 py-1 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setAllocatingPayment(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button
                onClick={() => {
                  const allocations = Object.entries(advAllocMap)
                    .filter(([_, v]) => parseFloat(v) > 0)
                    .map(([invoiceId, v]) => ({ invoiceId, amount: Number(parseFloat(v).toFixed(2)) }));
                  allocateAdvanceMutation.mutate({ paymentId: allocatingPayment.id, allocations });
                }}
                disabled={allocateAdvanceMutation.isPending}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold"
              >
                Apply Advance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reverse Payment Modal */}
      {reversingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center gap-2 text-rose-600 font-bold">
              <AlertTriangle className="w-5 h-5" /> Reverse Payment {reversingPayment.paymentNumber}
            </div>
            <p className="text-xs text-slate-600">
              Reversing ₹{parseFloat(reversingPayment.amount).toFixed(2)} restores customer dues and marks the audit ledger accordingly.
            </p>
            <textarea
              rows="2"
              required
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              placeholder="Reason for reversal (e.g. Cheque bounced, wrong entry)..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setReversingPayment(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button
                onClick={() => reverseMutation.mutate({ paymentId: reversingPayment.id, reason: reverseReason })}
                disabled={!reverseReason.trim() || reverseMutation.isPending}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Confirm Reversal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Opening Balance Modal */}
      {isOpenBalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4">
            <h3 className="font-bold text-slate-900">Adjust Customer Opening Balance</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">New Opening Receivable (₹)</label>
              <input
                type="number"
                step="0.01"
                value={newOpeningBalance}
                onChange={(e) => setNewOpeningBalance(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Audit Reason *</label>
              <input
                type="text"
                required
                value={openBalReason}
                onChange={(e) => setOpenBalReason(e.target.value)}
                placeholder="e.g. Carried forward Khata balance"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsOpenBalModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
              <button
                onClick={() => openBalMutation.mutate({ newOpeningBalance: Number(newOpeningBalance), reason: openBalReason })}
                disabled={!openBalReason.trim() || openBalMutation.isPending}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
              >
                Update Balance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Statement */}
      <StatementModal
        isOpen={isStatementOpen}
        onClose={() => setIsStatementOpen(false)}
        entityType="CUSTOMER"
        statementData={statementData?.data}
        isLoading={isStmtLoading}
        startDate={stmtStart}
        endDate={stmtEnd}
        onStartDateChange={setStmtStart}
        onEndDateChange={setStmtEnd}
      />
    </div>
  );
};

export default CustomerDetail;
