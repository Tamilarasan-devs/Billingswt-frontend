import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  BarChart3, Calendar, FileText, Download, Printer, 
  TrendingUp, CreditCard, ShoppingBag, Percent, ArrowUpDown, 
  Users, CheckCircle2, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getDailySalesReport } from '../services/reportService';
import InvoiceModal from '../components/InvoiceModal';

const DailySalesReport = () => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['daily-sales-report', date],
    queryFn: () => getDailySalesReport({ date }),
  });

  const report = data?.data;
  const summary = report?.summary || {};
  const paymentBreakdown = report?.paymentBreakdown || [];
  const topProducts = report?.topProducts || [];
  const invoices = report?.invoices || [];

  const handleExportCSV = () => {
    if (invoices.length === 0) {
      toast.error('No invoices to export for this date');
      return;
    }

    const headers = ['Invoice No', 'Date', 'Customer Name', 'Customer Mobile', 'Payment Mode', 'Items Count', 'Discount (INR)', 'Grand Total (INR)'];
    const rows = invoices.map(inv => [
      inv.invoiceNumber,
      new Date(inv.invoiceDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      `"${inv.customerName}"`,
      inv.customerMobile || 'N/A',
      inv.paymentMode || 'Cash',
      inv.items?.length || 0,
      inv.discount || 0,
      inv.grandTotal
    ]);

    // Summary at bottom
    rows.push([]);
    rows.push(['TOTAL INVOICES', summary.totalInvoices, '', '', '', '', 'TOTAL SALES', summary.totalSales]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Daily_Sales_Report_${date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-brand-600" />
            Daily Sales Report
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Audit end-of-day sales totals, payment collections, and top sold items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm text-sm">
            <Calendar className="w-4 h-4 text-brand-600" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="font-medium text-slate-700 text-sm focus:outline-none"
            />
          </div>

          <button
            onClick={() => setDate(todayStr)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Today
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm shadow-brand-600/20"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Printable Report Header */}
      <div className="hidden print:block text-center border-b pb-4 mb-4">
        <h1 className="text-2xl font-bold text-slate-900">DAILY SALES AUDIT REPORT</h1>
        <p className="text-sm text-slate-600">Report Date: {new Date(date).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gross Sales</div>
          <div className="text-2xl font-extrabold text-brand-600 mt-1">
            ₹{summary.totalSales ? parseFloat(summary.totalSales).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '0.00'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Total revenue collected</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Invoices</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {summary.totalInvoices || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Bills issued today</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Items Sold</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {summary.totalItemsSold || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Units deducted from stock</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Average Bill</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            ₹{summary.averageInvoiceValue ? parseFloat(summary.averageInvoiceValue).toFixed(2) : '0.00'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Ticket size per customer</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm col-span-2 lg:col-span-1">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Discounts Given</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">
            ₹{summary.totalDiscount ? parseFloat(summary.totalDiscount).toFixed(2) : '0.00'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Total promotional deductions</div>
        </div>
      </div>

      {/* Split View: Payment Mode Breakdown & Top Sold Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Mode Collection */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-brand-600" />
            Payment Collections Breakdown
          </h2>

          {paymentBreakdown.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              No payment transactions recorded for this date.
            </div>
          ) : (
            <div className="space-y-3">
              {paymentBreakdown.map((pm, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 border border-brand-200/60 flex items-center justify-center font-bold text-xs uppercase">
                      {pm.paymentMode.slice(0, 2)}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 text-sm capitalize">{pm.paymentMode}</div>
                      <div className="text-xs text-slate-400">{pm.count} bills</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 text-sm font-mono">
                      ₹{parseFloat(pm.total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      {summary.totalSales > 0 ? `${((pm.total / summary.totalSales) * 100).toFixed(1)}%` : '0%'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Products Sold */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            Top Selling Products ({date})
          </h2>

          {topProducts.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              No products sold on this date.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden text-xs">
              {topProducts.map((p, idx) => (
                <div key={idx} className="p-2.5 flex items-center justify-between hover:bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 text-center font-bold text-slate-400">{idx + 1}</span>
                    <div>
                      <div className="font-semibold text-slate-800">{p.productName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{p.productCode}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 font-mono">
                      ₹{parseFloat(p.totalRevenue).toFixed(2)}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-semibold">
                      {p.totalQuantitySold} {p.unit || 'units'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Itemized Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-600" />
            Daily Transaction Ledger ({invoices.length} Bills)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Payment Mode</th>
                <th className="py-3 px-4 text-center">Qty</th>
                <th className="py-3 px-4 text-right">Discount</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center print:hidden">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    Loading daily sales transactions...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No invoices recorded for {date}.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-brand-700 bg-brand-50/70 px-2 py-0.5 rounded-md border border-brand-200 text-xs">
                        {inv.invoiceNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(inv.invoiceDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{inv.customerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{inv.customerMobile}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 capitalize">
                        {inv.paymentMode || 'Cash'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">
                      {inv.totalQuantity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600">
                      {parseFloat(inv.discount || 0) > 0 ? `₹${parseFloat(inv.discount).toFixed(2)}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono text-sm">
                      ₹{parseFloat(inv.grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center print:hidden">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="p-1 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
                        title="View Full Bill"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Modal for Viewing Full Bill */}
      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          isOpen={!!selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};

export default DailySalesReport;
