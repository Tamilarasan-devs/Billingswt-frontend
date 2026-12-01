import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  FileText, Download, Calendar, Filter, PieChart, Layers, 
  RotateCcw, ShieldCheck, CheckCircle2, TrendingUp, AlertCircle,
  ArrowRight, Search, ChevronRight, Hash, Receipt
} from 'lucide-react';
import { 
  getGstTaxSummary, 
  getGstRateWiseSummary, 
  getHsnWiseSummary, 
  getGstInvoiceWiseDetails, 
  getCreditNotesReport 
} from '../services/gstReportService';

const getInitialDates = () => {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const formatDate = (d) => d.toISOString().split('T')[0];
  return {
    start: formatDate(firstDay),
    end: formatDate(now)
  };
};

const GstReports = () => {
  const initial = getInitialDates();
  const [startDate, setStartDate] = useState(initial.start);
  const [endDate, setEndDate] = useState(initial.end);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'rate', 'hsn', 'invoices', 'credit-notes'
  const [invoicePage, setInvoicePage] = useState(1);
  const [cnPage, setCnPage] = useState(1);

  // Queries
  const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['gstTaxSummary', startDate, endDate],
    queryFn: () => getGstTaxSummary({ startDate, endDate }),
    enabled: activeTab === 'summary'
  });

  const { data: rateData, isLoading: isRateLoading } = useQuery({
    queryKey: ['gstRateSummary', startDate, endDate],
    queryFn: () => getGstRateWiseSummary({ startDate, endDate }),
    enabled: activeTab === 'rate'
  });

  const { data: hsnData, isLoading: isHsnLoading } = useQuery({
    queryKey: ['gstHsnSummary', startDate, endDate],
    queryFn: () => getHsnWiseSummary({ startDate, endDate }),
    enabled: activeTab === 'hsn'
  });

  const { data: invoicesData, isLoading: isInvoicesLoading } = useQuery({
    queryKey: ['gstInvoiceWise', startDate, endDate, invoicePage],
    queryFn: () => getGstInvoiceWiseDetails({ startDate, endDate, page: invoicePage, limit: 20 }),
    enabled: activeTab === 'invoices'
  });

  const { data: cnData, isLoading: isCnLoading } = useQuery({
    queryKey: ['gstCreditNotes', startDate, endDate, cnPage],
    queryFn: () => getCreditNotesReport({ startDate, endDate, page: cnPage, limit: 20 }),
    enabled: activeTab === 'credit-notes'
  });

  const handleDatePreset = (preset) => {
    const now = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];
    if (preset === 'this-month') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(formatDate(first));
      setEndDate(formatDate(now));
    } else if (preset === 'last-month') {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      setStartDate(formatDate(first));
      setEndDate(formatDate(last));
    } else if (preset === 'this-quarter') {
      const currentQuarter = Math.floor(now.getMonth() / 3);
      const first = new Date(now.getFullYear(), currentQuarter * 3, 1);
      setStartDate(formatDate(first));
      setEndDate(formatDate(now));
    }
  };

  // CSV Export utility
  const handleExportCSV = () => {
    let filename = `GST_Report_${activeTab}_${startDate}_to_${endDate}.csv`;
    let rows = [];

    if (activeTab === 'summary' && summaryData?.data) {
      const s = summaryData.data;
      rows = [
        ['GST Statutory Summary Report'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['Metric', 'Gross Sales Tax', 'Credit Note Reversals', 'Net Tax Liability'],
        ['Taxable Amount (INR)', s.grossSalesTax.taxableAmount, s.creditNoteReversals.taxableAmount, s.netTaxLiability.taxableAmount],
        ['CGST (INR)', s.grossSalesTax.cgst, s.creditNoteReversals.cgst, s.netTaxLiability.cgst],
        ['SGST (INR)', s.grossSalesTax.sgst, s.creditNoteReversals.sgst, s.netTaxLiability.sgst],
        ['IGST (INR)', s.grossSalesTax.igst, s.creditNoteReversals.igst, s.netTaxLiability.igst],
        ['Total GST Tax (INR)', s.grossSalesTax.totalTax, s.creditNoteReversals.totalTax, s.netTaxLiability.totalTax],
        ['Total Invoiced / Reversed Value', s.grossSalesTax.invoiceValue, s.creditNoteReversals.creditNoteValue, s.grossSalesTax.invoiceValue - s.creditNoteReversals.creditNoteValue]
      ];
    } else if (activeTab === 'rate' && rateData?.data?.rateWise) {
      rows = [
        ['GST Rate-wise Sales Summary'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['GST Rate (%)', 'Invoices Count', 'Taxable Amount (INR)', 'CGST (INR)', 'SGST (INR)', 'IGST (INR)', 'Total Tax (INR)', 'Total Value (INR)']
      ];
      rateData.data.rateWise.forEach(r => {
        rows.push([`${r.gstRate}%`, r.invoiceCount, r.taxableAmount, r.cgstAmount, r.sgstAmount, r.igstAmount, r.totalTax, r.totalValue]);
      });
    } else if (activeTab === 'hsn' && hsnData?.data?.hsnSummary) {
      rows = [
        ['HSN/SAC-wise Sales Summary'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['HSN/SAC Code', 'Product Name', 'UOM', 'GST Rate (%)', 'Total Qty', 'Taxable Amount (INR)', 'CGST (INR)', 'SGST (INR)', 'IGST (INR)', 'Total Tax (INR)', 'Total Value (INR)']
      ];
      hsnData.data.hsnSummary.forEach(h => {
        rows.push([`"${h.hsnCode}"`, `"${h.productName}"`, h.unit, `${h.gstRate}%`, h.totalQuantity, h.taxableAmount, h.cgstAmount, h.sgstAmount, h.igstAmount, h.totalTax, h.totalValue]);
      });
    } else if (activeTab === 'invoices' && invoicesData?.data?.invoices) {
      rows = [
        ['GST Invoice-wise Details'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['Invoice Number', 'Invoice Date', 'Customer Name', 'Buyer GSTIN', 'Place of Supply', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Grand Total', 'Status']
      ];
      invoicesData.data.invoices.forEach(inv => {
        rows.push([
          `"${inv.invoiceNumber}"`,
          new Date(inv.invoiceDate).toLocaleDateString(),
          `"${inv.customerName}"`,
          inv.buyerGstinSnapshot || 'B2C',
          `"${inv.placeOfSupply || 'N/A'}"`,
          inv.taxableAmount,
          inv.cgstAmount,
          inv.sgstAmount,
          inv.igstAmount,
          inv.totalTaxAmount,
          inv.grandTotal,
          inv.status
        ]);
      });
    } else if (activeTab === 'credit-notes' && cnData?.data?.creditNotes) {
      rows = [
        ['GST Credit Notes & Tax Reversals'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['Credit Note Number', 'Date', 'Original Invoice', 'Customer Name', 'Reason', 'Taxable Reversed', 'CGST Reversed', 'SGST Reversed', 'IGST Reversed', 'Total Tax Reversed', 'Total Value']
      ];
      cnData.data.creditNotes.forEach(cn => {
        rows.push([
          `"${cn.creditNoteNumber}"`,
          new Date(cn.creditNoteDate).toLocaleDateString(),
          `"${cn.originalInvoiceNumber}"`,
          `"${cn.customerName}"`,
          `"${cn.reason || 'Return'}"`,
          cn.taxableAmount,
          cn.cgstAmount,
          cn.sgstAmount,
          cn.igstAmount,
          cn.totalTaxAmount,
          cn.grandTotal
        ]);
      });
    }

    if (rows.length === 0) return;

    const csvContent = rows.map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">GST Reports & Compliance</h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Statutory sales summaries, rate-wise breakdowns, HSN aggregates, and audit-ready credit notes.
              </p>
            </div>
          </div>
        </div>

        {/* Date Filter & Export Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm text-xs">
            <button
              onClick={() => handleDatePreset('this-month')}
              className="px-3 py-1.5 rounded-lg font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              This Month
            </button>
            <button
              onClick={() => handleDatePreset('last-month')}
              className="px-3 py-1.5 rounded-lg font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              Last Month
            </button>
            <button
              onClick={() => handleDatePreset('this-quarter')}
              className="px-3 py-1.5 rounded-lg font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              This Quarter
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none"
            />
            <span className="text-slate-300">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent font-medium text-slate-700 outline-none"
            />
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all shadow-sm hover:shadow"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px overflow-x-auto">
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'summary'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Net Tax Liability</span>
        </button>

        <button
          onClick={() => setActiveTab('rate')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'rate'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PieChart className="w-4 h-4" />
          <span>Rate-wise Breakdown</span>
        </button>

        <button
          onClick={() => setActiveTab('hsn')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'hsn'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>HSN / SAC Summary</span>
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'invoices'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>GST Invoices Ledger</span>
        </button>

        <button
          onClick={() => setActiveTab('credit-notes')}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'credit-notes'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Credit Notes & Reversals</span>
        </button>
      </div>

      {/* TAB CONTENT 1: Summary & Net Tax Liability */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          {isSummaryLoading ? (
            <div className="py-20 text-center text-slate-400">Loading statutory tax summary...</div>
          ) : summaryData?.data ? (
            <>
              {/* Highlight Cards for Net Liability */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Net Taxable Value</span>
                  <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                    ₹{summaryData.data.netTaxLiability.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Gross: ₹{summaryData.data.grossSalesTax.taxableAmount.toLocaleString()} - Returns: ₹{summaryData.data.creditNoteReversals.taxableAmount.toLocaleString()}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Net CGST Payable</span>
                  <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                    ₹{summaryData.data.netTaxLiability.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Central Goods & Services Tax</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Net SGST Payable</span>
                  <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                    ₹{summaryData.data.netTaxLiability.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">State Goods & Services Tax</p>
                </div>

                <div className="bg-brand-900 text-white p-5 rounded-2xl shadow-md border-t-4 border-gold-500">
                  <span className="text-xs font-bold uppercase tracking-wider block text-gold-200">Total Net Tax Liability</span>
                  <p className="text-3xl font-black mt-1 font-mono text-white">
                    ₹{summaryData.data.netTaxLiability.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-brand-100/80 mt-1">Payable under GSTR-1 / GSTR-3B</p>
                </div>
              </div>

              {/* Statutory Reconciliation Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Tax Reconciliation & Reversal Breakdown</h3>
                  <span className="text-xs text-slate-400">All figures in INR</span>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3.5">Tax Component</th>
                      <th className="px-6 py-3.5 text-right">Gross Sales Tax ({summaryData.data.grossSalesTax.totalGstInvoices} Invoices)</th>
                      <th className="px-6 py-3.5 text-right">Credit Note Reversals ({summaryData.data.creditNoteReversals.totalCreditNotes} CNs)</th>
                      <th className="px-6 py-3.5 text-right text-emerald-700">Net Tax Liability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                    <tr>
                      <td className="px-6 py-3.5 font-sans font-bold text-slate-900">Taxable Value</td>
                      <td className="px-6 py-3.5 text-right">₹{summaryData.data.grossSalesTax.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right text-rose-600">-₹{summaryData.data.creditNoteReversals.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right font-black text-slate-900">₹{summaryData.data.netTaxLiability.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3.5 font-sans font-bold text-slate-900">Central Tax (CGST)</td>
                      <td className="px-6 py-3.5 text-right">₹{summaryData.data.grossSalesTax.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right text-rose-600">-₹{summaryData.data.creditNoteReversals.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right font-black text-emerald-700">₹{summaryData.data.netTaxLiability.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3.5 font-sans font-bold text-slate-900">State Tax (SGST)</td>
                      <td className="px-6 py-3.5 text-right">₹{summaryData.data.grossSalesTax.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right text-rose-600">-₹{summaryData.data.creditNoteReversals.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right font-black text-emerald-700">₹{summaryData.data.netTaxLiability.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-3.5 font-sans font-bold text-slate-900">Integrated Tax (IGST)</td>
                      <td className="px-6 py-3.5 text-right">₹{summaryData.data.grossSalesTax.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right text-rose-600">-₹{summaryData.data.creditNoteReversals.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right font-black text-amber-700">₹{summaryData.data.netTaxLiability.igst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr className="bg-slate-50/80 font-bold">
                      <td className="px-6 py-4 font-sans font-black text-slate-900">Total Tax Amount</td>
                      <td className="px-6 py-4 text-right">₹{summaryData.data.grossSalesTax.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-4 text-right text-rose-600">-₹{summaryData.data.creditNoteReversals.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-4 text-right font-black text-emerald-700 text-sm">₹{summaryData.data.netTaxLiability.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">No GST transactions found for this period.</div>
          )}
        </div>
      )}

      {/* TAB CONTENT 2: Rate-wise Breakdown */}
      {activeTab === 'rate' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">GST Rate-wise Sales Summary (GSTR-1 Slab Breakdown)</h3>
          </div>
          {isRateLoading ? (
            <div className="py-20 text-center text-slate-400">Loading rate-wise breakdown...</div>
          ) : rateData?.data?.rateWise?.length ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3.5">Tax Slab (%)</th>
                  <th className="px-6 py-3.5 text-center">Invoices</th>
                  <th className="px-6 py-3.5 text-right">Taxable Value (INR)</th>
                  <th className="px-6 py-3.5 text-right">CGST</th>
                  <th className="px-6 py-3.5 text-right">SGST</th>
                  <th className="px-6 py-3.5 text-right">IGST</th>
                  <th className="px-6 py-3.5 text-right">Total Tax (INR)</th>
                  <th className="px-6 py-3.5 text-right">Total Value (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                {rateData.data.rateWise.map((r) => (
                  <tr key={r.gstRate} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3.5 font-sans font-bold text-slate-900">
                      <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 font-mono font-bold">
                        {r.gstRate}%
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-center">{r.invoiceCount}</td>
                    <td className="px-6 py-3.5 text-right">₹{r.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="px-6 py-3.5 text-right">₹{r.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="px-6 py-3.5 text-right">₹{r.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="px-6 py-3.5 text-right">₹{r.igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="px-6 py-3.5 text-right font-bold text-emerald-700">₹{r.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td className="px-6 py-3.5 text-right font-black text-slate-900">₹{r.totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-12 text-center text-slate-400">No GST transactions found for this date range.</div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: HSN/SAC Summary */}
      {activeTab === 'hsn' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">HSN/SAC-wise Product Summary (Mandatory for GST Audit)</h3>
          </div>
          {isHsnLoading ? (
            <div className="py-20 text-center text-slate-400">Loading HSN summary...</div>
          ) : hsnData?.data?.hsnSummary?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3.5">HSN / SAC</th>
                    <th className="px-6 py-3.5">Product Description</th>
                    <th className="px-6 py-3.5 text-center">UOM</th>
                    <th className="px-6 py-3.5 text-center">GST Rate</th>
                    <th className="px-6 py-3.5 text-right">Total Qty</th>
                    <th className="px-6 py-3.5 text-right">Taxable Value</th>
                    <th className="px-6 py-3.5 text-right">CGST</th>
                    <th className="px-6 py-3.5 text-right">SGST</th>
                    <th className="px-6 py-3.5 text-right">IGST</th>
                    <th className="px-6 py-3.5 text-right">Total Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                  {hsnData.data.hsnSummary.map((h, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="px-6 py-3.5 font-bold text-slate-900">{h.hsnCode}</td>
                      <td className="px-6 py-3.5 font-sans font-semibold text-slate-800">{h.productName}</td>
                      <td className="px-6 py-3.5 text-center uppercase text-slate-500">{h.unit || 'PCS'}</td>
                      <td className="px-6 py-3.5 text-center">{h.gstRate}%</td>
                      <td className="px-6 py-3.5 text-right font-bold">{h.totalQuantity.toFixed(2)}</td>
                      <td className="px-6 py-3.5 text-right">₹{h.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right">₹{h.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right">₹{h.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right">₹{h.igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-3.5 text-right font-black text-emerald-700">₹{h.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400">No HSN product sales recorded in this period.</div>
          )}
        </div>
      )}

      {/* TAB CONTENT 4: Invoice-wise GST Ledger */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">GST Invoice-wise Register</h3>
            <span className="text-xs text-slate-400">Total: {invoicesData?.data?.total || 0} Invoices</span>
          </div>
          {isInvoicesLoading ? (
            <div className="py-20 text-center text-slate-400">Loading invoice-wise details...</div>
          ) : invoicesData?.data?.invoices?.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3.5">Invoice No</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Customer / POS</th>
                      <th className="px-6 py-3.5">Buyer GSTIN</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Taxable</th>
                      <th className="px-6 py-3.5 text-right">CGST</th>
                      <th className="px-6 py-3.5 text-right">SGST</th>
                      <th className="px-6 py-3.5 text-right">IGST</th>
                      <th className="px-6 py-3.5 text-right">Total Tax</th>
                      <th className="px-6 py-3.5 text-right">Grand Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                    {invoicesData.data.invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-bold text-slate-900">{inv.invoiceNumber}</td>
                        <td className="px-6 py-3.5 text-slate-500">{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                        <td className="px-6 py-3.5 font-sans font-semibold text-slate-800">
                          {inv.customerName}
                          <span className="block text-[10px] text-slate-400 font-mono">{inv.placeOfSupply || 'Karnataka'}</span>
                        </td>
                        <td className="px-6 py-3.5 text-slate-600">{inv.buyerGstinSnapshot || 'B2C (Consumer)'}</td>
                        <td className="px-6 py-3.5 font-sans">
                          {inv.status === 'CANCELLED' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Cancelled
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(inv.taxableAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(inv.cgstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(inv.sgstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(inv.igstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right font-bold text-emerald-700">₹{parseFloat(inv.totalTaxAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right font-black text-slate-900">₹{parseFloat(inv.grandTotal || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {invoicesData.data.totalPages > 1 && (
                <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Page {invoicesData.data.page} of {invoicesData.data.totalPages}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setInvoicePage(p => Math.max(1, p - 1))}
                      disabled={invoicePage === 1}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setInvoicePage(p => Math.min(invoicesData.data.totalPages, p + 1))}
                      disabled={invoicePage === invoicesData.data.totalPages}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">No GST invoices recorded for this period.</div>
          )}
        </div>
      )}

      {/* TAB CONTENT 5: Credit Notes & Reversals */}
      {activeTab === 'credit-notes' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Credit Notes & Statutory Tax Reversal Ledger</h3>
            <span className="text-xs text-slate-400">Total: {cnData?.data?.total || 0} Credit Notes</span>
          </div>
          {isCnLoading ? (
            <div className="py-20 text-center text-slate-400">Loading credit notes...</div>
          ) : cnData?.data?.creditNotes?.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3.5">Credit Note No</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Original Invoice</th>
                      <th className="px-6 py-3.5">Customer</th>
                      <th className="px-6 py-3.5">Reason</th>
                      <th className="px-6 py-3.5 text-right">Taxable Reversed</th>
                      <th className="px-6 py-3.5 text-right">CGST Rev.</th>
                      <th className="px-6 py-3.5 text-right">SGST Rev.</th>
                      <th className="px-6 py-3.5 text-right">IGST Rev.</th>
                      <th className="px-6 py-3.5 text-right text-rose-700">Total Tax Reversal</th>
                      <th className="px-6 py-3.5 text-right">Credit Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                    {cnData.data.creditNotes.map((cn) => (
                      <tr key={cn.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-bold text-rose-700">{cn.creditNoteNumber}</td>
                        <td className="px-6 py-3.5 text-slate-500">{new Date(cn.creditNoteDate).toLocaleDateString()}</td>
                        <td className="px-6 py-3.5 text-slate-700 font-semibold">{cn.originalInvoiceNumber}</td>
                        <td className="px-6 py-3.5 font-sans font-semibold text-slate-800">{cn.customerName}</td>
                        <td className="px-6 py-3.5 font-sans text-slate-500 max-w-[150px] truncate" title={cn.reason}>
                          {cn.reason || 'Customer Return'}
                        </td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(cn.taxableAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(cn.cgstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(cn.sgstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{parseFloat(cn.igstAmount || 0).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right font-bold text-rose-700">
                          -₹{parseFloat(cn.totalTaxAmount || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-black text-slate-900">
                          ₹{parseFloat(cn.grandTotal || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {cnData.data.totalPages > 1 && (
                <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Page {cnData.data.page} of {cnData.data.totalPages}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCnPage(p => Math.max(1, p - 1))}
                      disabled={cnPage === 1}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCnPage(p => Math.min(cnData.data.totalPages, p + 1))}
                      disabled={cnPage === cnData.data.totalPages}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">No credit notes issued in this date range.</div>
          )}
        </div>
      )}
    </div>
  );
};

export default GstReports;
