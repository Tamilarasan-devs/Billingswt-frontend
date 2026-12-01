import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Building2, Phone, Mail, CreditCard, RotateCcw,
  FileText, Printer, Plus, CheckCircle2, AlertTriangle, Edit3, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getSupplier, getSupplierLedger, getSupplierStatement,
  recordSupplierPayment, reverseSupplierPayment, adjustSupplierOpeningBalance
} from '../services/supplierService';
import StatementModal from '../components/StatementModal';

const SupplierDetail = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('ledger'); // 'ledger' | 'purchases' | 'payments' | 'open'
  const [ledgerStartDate, setLedgerStartDate] = useState('');
  const [ledgerEndDate, setLedgerEndDate] = useState('');

  // Statement Modal
  const [isStatementOpen, setIsStatementOpen] = useState(false);
  const [stmtStart, setStmtStart] = useState('');
  const [stmtEnd, setStmtEnd] = useState('');

  // Record Payment Modal
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [allocMap, setAllocMap] = useState({}); // { purchaseId: amountString }
  const [payIdempKey, setPayIdempKey] = useState('');

  // Reverse Payment Modal
  const [reversingPayment, setReversingPayment] = useState(null);
  const [reverseReason, setReverseReason] = useState('');

  // Opening Balance Adjustment Modal
  const [isOpenBalModalOpen, setIsOpenBalModalOpen] = useState(false);
  const [newOpeningBalance, setNewOpeningBalance] = useState(0);
  const [openBalReason, setOpenBalReason] = useState('');

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['supplier', id],
    queryFn: () => getSupplier(id)
  });

  const { data: ledgerData, isLoading: isLedgerLoading } = useQuery({
    queryKey: ['supplier-ledger', id, ledgerStartDate, ledgerEndDate],
    queryFn: () => getSupplierLedger(id, { startDate: ledgerStartDate, endDate: ledgerEndDate })
  });

  const { data: statementData, isLoading: isStmtLoading } = useQuery({
    queryKey: ['supplier-statement', id, stmtStart, stmtEnd],
    queryFn: () => getSupplierStatement(id, { startDate: stmtStart, endDate: stmtEnd }),
    enabled: isStatementOpen
  });

  const supplier = detailData?.data?.supplier;
  const metrics = detailData?.data?.metrics || {};
  const purchases = detailData?.data?.purchases || [];
  const outstandingPurchases = detailData?.data?.outstandingPurchases || [];
  const payments = detailData?.data?.payments || [];
  const ledger = ledgerData?.data?.ledger || [];

  const payMutation = useMutation({
    mutationFn: recordSupplierPayment,
    onSuccess: () => {
      toast.success('Supplier payment recorded successfully');
      queryClient.invalidateQueries(['supplier', id]);
      queryClient.invalidateQueries(['supplier-ledger', id]);
      queryClient.invalidateQueries(['suppliers']);
      queryClient.invalidateQueries(['purchases']);
      queryClient.invalidateQueries(['dashboardStats']);
      setIsPayModalOpen(false);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    }
  });

  const reverseMutation = useMutation({
    mutationFn: ({ paymentId, reason }) => reverseSupplierPayment(paymentId, reason),
    onSuccess: () => {
      toast.success('Supplier payment reversed and balances recalculated');
      queryClient.invalidateQueries(['supplier', id]);
      queryClient.invalidateQueries(['supplier-ledger', id]);
      queryClient.invalidateQueries(['suppliers']);
      queryClient.invalidateQueries(['purchases']);
      setReversingPayment(null);
      setReverseReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to reverse payment');
    }
  });

  const openBalMutation = useMutation({
    mutationFn: (payload) => adjustSupplierOpeningBalance(id, payload),
    onSuccess: () => {
      toast.success('Opening balance updated cleanly');
      queryClient.invalidateQueries(['supplier', id]);
      queryClient.invalidateQueries(['supplier-ledger', id]);
      queryClient.invalidateQueries(['suppliers']);
      setIsOpenBalModalOpen(false);
      setOpenBalReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to adjust opening balance');
    }
  });

  const openPayModal = (prefillPurchase = null) => {
    const uniqueKey = `spay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setPayIdempKey(uniqueKey);
    setPayMethod('Cash');
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayRef('');
    setPayNotes('');

    if (prefillPurchase) {
      const due = String(parseFloat(prefillPurchase.outstandingAmount || 0).toFixed(2));
      setPayAmount(due);
      setAllocMap({ [prefillPurchase.id]: due });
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

  const handlePaySubmit = (e) => {
    e.preventDefault();
    if (payAmountNum <= 0) {
      toast.error('Payment amount must be greater than zero');
      return;
    }
    if (totalAllocatedInModal > payAmountNum + 0.001) {
      toast.error('Allocated amounts exceed the payment amount');
      return;
    }

    const allocations = Object.entries(allocMap)
      .filter(([_, val]) => parseFloat(val) > 0)
      .map(([purchaseId, val]) => ({
        purchaseId,
        amount: Number(parseFloat(val).toFixed(2))
      }));

    payMutation.mutate({
      supplierId: id,
      amount: payAmountNum,
      paymentDate: payDate,
      paymentMethod: payMethod,
      transactionReference: payRef,
      notes: payNotes,
      idempotencyKey: payIdempKey,
      allocations
    });
  };

  if (isLoading) {
    return <div className="p-12 text-center text-slate-400">Loading supplier ledger...</div>;
  }

  if (!supplier) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-slate-600 font-semibold">Supplier not found.</p>
        <Link to="/suppliers" className="text-brand-600 font-bold text-sm hover:underline">← Back to Suppliers</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-start gap-3">
          <Link to="/suppliers" className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 mt-0.5">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{supplier.supplierName}</h1>
              {!supplier.isActive && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-500">Inactive</span>
              )}
            </div>
            {supplier.businessName && <p className="text-sm font-semibold text-brand-600">{supplier.businessName}</p>}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
              <span className="inline-flex items-center gap-1 font-mono"><Phone className="w-3.5 h-3.5" /> {supplier.mobileNumber}</span>
              {supplier.email && <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {supplier.email}</span>}
              {supplier.gstin && <span className="font-mono font-semibold text-slate-700">GSTIN: {supplier.gstin}</span>}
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
            <CreditCard className="w-4 h-4" /> Record Payment
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Opening Balance</div>
          <div className="text-xl font-extrabold text-slate-800 mt-1 font-mono">
            ₹{Number(metrics.openingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Purchases</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1 font-mono">
            ₹{Number(metrics.totalPurchases || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{metrics.purchaseCount || 0} bills</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Paid</div>
          <div className="text-xl font-extrabold text-emerald-600 mt-1 font-mono">
            ₹{Number(metrics.totalPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          {metrics.lastPaymentDate && (
            <div className="text-xs text-slate-400 mt-0.5">Last: {new Date(metrics.lastPaymentDate).toLocaleDateString()}</div>
          )}
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Unallocated Advance</div>
          <div className="text-xl font-extrabold text-gold-700 mt-1 font-mono">
            ₹{Number(metrics.unallocatedAdvance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-rose-200 bg-rose-50/30 shadow-sm col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold text-rose-500 uppercase tracking-wider">Outstanding Payable</div>
          <div className="text-2xl font-black text-rose-600 mt-1 font-mono">
            ₹{Number(metrics.outstandingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/50">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ledger', label: 'Supplier Ledger' },
              { id: 'open', label: `Unpaid Bills (${outstandingPurchases.length})` },
              { id: 'purchases', label: `All Purchases (${purchases.length})` },
              { id: 'payments', label: `Payment History (${payments.length})` }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  activeTab === t.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'ledger' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={ledgerStartDate}
                onChange={(e) => setLedgerStartDate(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={ledgerEndDate}
                onChange={(e) => setLedgerEndDate(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200"
              />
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
                  <th className="py-3 px-4 text-right">Paid / Debit (₹)</th>
                  <th className="py-3 px-4 text-right">Payable / Credit (₹)</th>
                  <th className="py-3 px-4 text-right">Running Payable (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLedgerLoading ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">Loading ledger...</td></tr>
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
                      <td className="py-3 px-4 text-right font-mono text-emerald-700 font-semibold">
                        {row.debit > 0 ? `₹${Number(row.debit).toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-rose-700 font-semibold">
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
                  <th className="py-3 px-4">Purchase #</th>
                  <th className="py-3 px-4">Supplier Inv #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Total (₹)</th>
                  <th className="py-3 px-4 text-right">Paid (₹)</th>
                  <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstandingPurchases.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">All purchase bills are settled!</td></tr>
                ) : (
                  outstandingPurchases.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-brand-700">{p.purchaseNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{p.supplierInvoiceNumber || '—'}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(p.purchaseDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{parseFloat(p.totalAmount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{parseFloat(p.paidAmount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">₹{parseFloat(p.outstandingAmount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openPayModal(p)}
                          className="px-3 py-1 bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white rounded-lg font-bold transition-colors"
                        >
                          Pay Bill
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'purchases' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Purchase #</th>
                  <th className="py-3 px-4">Supplier Inv #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Total (₹)</th>
                  <th className="py-3 px-4 text-right">Paid (₹)</th>
                  <th className="py-3 px-4 text-right">Outstanding (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">No purchase history found.</td></tr>
                ) : (
                  purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800">{p.purchaseNumber}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{p.supplierInvoiceNumber || '—'}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(p.purchaseDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700' :
                          p.paymentStatus === 'PARTIALLY_PAID' ? 'bg-amber-50 text-amber-700' :
                          p.paymentStatus === 'CANCELLED' ? 'bg-slate-100 text-slate-500' :
                          'bg-rose-50 text-rose-700'
                        }`}>
                          {p.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold">₹{parseFloat(p.totalAmount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{parseFloat(p.paidAmount || 0).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">₹{parseFloat(p.outstandingAmount || 0).toFixed(2)}</td>
                    </tr>
                  ))
                )}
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
                  <th className="py-3 px-4">Allocations</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr><td colSpan="7" className="py-10 text-center text-slate-400">No payments recorded yet.</td></tr>
                ) : (
                  payments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{pay.paymentNumber}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(pay.paymentDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{pay.paymentMethod}</div>
                        {pay.transactionReference && <div className="text-[10px] font-mono text-slate-400">Ref: {pay.transactionReference}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {pay.allocations && pay.allocations.length > 0 ? (
                          <div className="space-y-0.5">
                            {pay.allocations.map(a => (
                              <div key={a.id} className="text-[11px] font-mono text-slate-600">
                                {a.purchase?.purchaseNumber}: ₹{parseFloat(a.allocatedAmount).toFixed(2)}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-gold-700 font-semibold">Unallocated Advance: ₹{parseFloat(pay.unallocatedAmount).toFixed(2)}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">₹{parseFloat(pay.amount).toFixed(2)}</td>
                      <td className="py-3 px-4 text-center">
                        {pay.status === 'REVERSED' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700" title={pay.reversalReason}>
                            REVERSED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            COMPLETED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {pay.status === 'COMPLETED' && (
                          <button
                            onClick={() => setReversingPayment(pay)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                          >
                            <RotateCcw className="w-3 h-3" /> Reverse
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Record Supplier Payment Modal */}
      {isPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Record Supplier Payment</h2>
              <button onClick={() => setIsPayModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handlePaySubmit} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Amount (₹) *</label>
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
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Payment Method *</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Reference / UTR / Cheque #</label>
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Optional txn reference"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {outstandingPurchases.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase">Allocate to Unpaid Purchase Bills (Optional)</label>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-44 overflow-y-auto">
                    {outstandingPurchases.map(p => (
                      <div key={p.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-mono font-bold text-slate-800">{p.purchaseNumber}</div>
                          <div className="text-[11px] text-slate-500">Due: ₹{parseFloat(p.outstandingAmount).toFixed(2)}</div>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={parseFloat(p.outstandingAmount)}
                          placeholder="0.00"
                          value={allocMap[p.id] || ''}
                          onChange={(e) => setAllocMap({ ...allocMap, [p.id]: e.target.value })}
                          className="w-28 text-right px-2 py-1 rounded-lg border border-slate-200 font-mono"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 px-1">
                    <span>Allocated: <strong className="text-slate-800">₹{totalAllocatedInModal.toFixed(2)}</strong></span>
                    <span>Unallocated Advance: <strong className="text-gold-700">₹{unallocatedAdvanceInModal.toFixed(2)}</strong></span>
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
                  {payMutation.isPending ? 'Recording...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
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
              Reversing ₹{parseFloat(reversingPayment.amount).toFixed(2)} preserves the audit entry and recalculates all affected purchase balances.
            </p>
            <textarea
              rows="2"
              required
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              placeholder="Reason for reversal (required)..."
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
            <h3 className="font-bold text-slate-900">Adjust Supplier Opening Balance</h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">New Opening Payable (₹)</label>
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
                placeholder="e.g. Verified opening ledger carry-forward"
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

      {/* Printable Supplier Statement Modal */}
      <StatementModal
        isOpen={isStatementOpen}
        onClose={() => setIsStatementOpen(false)}
        entityType="SUPPLIER"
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

export default SupplierDetail;
