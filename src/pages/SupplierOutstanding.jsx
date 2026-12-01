import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Building2, Search, Download, ArrowUpRight, Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getSupplierOutstandingReport } from '../services/outstandingReportService';

const SupplierOutstanding = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('outstanding_desc');

  const { data, isLoading } = useQuery({
    queryKey: ['supplier-outstanding', page, search, paymentStatus, minAmount, maxAmount, startDate, endDate, sortBy],
    queryFn: () => getSupplierOutstandingReport({
      page,
      limit: 15,
      search,
      paymentStatus,
      minAmount,
      maxAmount,
      startDate,
      endDate,
      sortBy
    }),
    keepPreviousData: true
  });

  const report = data?.data || {};
  const summary = report.summary || {};
  const suppliers = report.suppliers || [];
  const totalPages = report.totalPages || 1;

  const handleExportCSV = () => {
    if (suppliers.length === 0) {
      toast.error('No records to export');
      return;
    }
    const headers = ['Supplier Name', 'Business Name', 'Mobile', 'Total Billed (INR)', 'Total Paid (INR)', 'Outstanding Payable (INR)', 'Last Payment'];
    const rows = suppliers.map(s => [
      `"${s.supplierName}"`,
      `"${s.businessName || ''}"`,
      s.mobileNumber,
      s.totalPurchases,
      s.totalPaid,
      s.outstandingBalance,
      s.lastPaymentDate ? new Date(s.lastPaymentDate).toLocaleDateString() : 'N/A'
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Supplier_Outstanding_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-7 h-7 text-brand-600" />
            Supplier Outstanding (Payables)
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Track vendor payables, partial purchase bills, and record supplier settlements.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold shadow-sm"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-rose-200 bg-rose-50/20 shadow-sm">
          <div className="text-xs font-bold text-rose-500 uppercase">Total Supplier Payables</div>
          <div className="text-2xl font-black text-rose-600 mt-1 font-mono">
            ₹{Number(summary.totalOutstanding || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Suppliers With Balance</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{summary.totalSuppliersWithDue || 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search supplier, business or mobile..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <select
          value={paymentStatus}
          onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        >
          <option value="">All Payable Statuses</option>
          <option value="UNPAID">Has Unpaid Bills</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
        </select>
        <input
          type="number"
          placeholder="Min Payable ₹"
          value={minAmount}
          onChange={(e) => { setMinAmount(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
        />
        <input
          type="number"
          placeholder="Max Payable ₹"
          value={maxAmount}
          onChange={(e) => { setMaxAmount(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
        />
        <select
          value={sortBy}
          onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
        >
          <option value="outstanding_desc">Highest Payable First</option>
          <option value="outstanding_asc">Lowest Payable First</option>
          <option value="name_asc">Name (A-Z)</option>
          <option value="recent_payment">Recent Payment</option>
        </select>
        <div className="lg:col-span-3 flex items-center gap-2 text-xs text-slate-500">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setPage(1); }} className="px-2 py-1.5 rounded-lg border border-slate-200" />
          <span>to</span>
          <input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setPage(1); }} className="px-2 py-1.5 rounded-lg border border-slate-200" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4">Supplier / Business</th>
                <th className="py-3 px-4">Mobile</th>
                <th className="py-3 px-4 text-right">Billed (₹)</th>
                <th className="py-3 px-4 text-right">Paid (₹)</th>
                <th className="py-3 px-4 text-right">Payable Balance (₹)</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan="6" className="py-10 text-center text-slate-400">Loading supplier payables...</td></tr>
              ) : suppliers.length === 0 ? (
                <tr><td colSpan="6" className="py-10 text-center text-slate-400">No suppliers match these outstanding criteria.</td></tr>
              ) : (
                suppliers.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{s.supplierName}</div>
                      {s.businessName && <div className="text-slate-500">{s.businessName}</div>}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{s.mobileNumber}</td>
                    <td className="py-3 px-4 text-right font-mono">₹{Number(s.totalPurchases).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700">₹{Number(s.totalPaid).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-mono font-black text-rose-600 text-sm">
                      ₹{Number(s.outstandingBalance).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/suppliers/${s.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white rounded-lg font-bold transition-colors"
                      >
                        Ledger & Pay <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-50">Previous</button>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupplierOutstanding;
