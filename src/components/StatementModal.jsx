import React from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileText } from 'lucide-react';

/**
 * Reusable Printable A4 Account Statement Modal for both Customers and Suppliers.
 */
const StatementModal = ({
  isOpen,
  onClose,
  entityType = 'CUSTOMER', // 'CUSTOMER' | 'SUPPLIER'
  statementData,
  isLoading,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange
}) => {
  if (!isOpen) return null;

  const business = statementData?.businessProfile || {};
  const party = entityType === 'SUPPLIER' ? statementData?.supplier : statementData?.customer;
  const summary = statementData?.summary || {};
  const ledger = statementData?.ledger || [];

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm print:p-0 print:static print:bg-white">
      <div className="bg-slate-100 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden border border-slate-200 print:shadow-none print:w-full print:max-w-full print:h-auto print:overflow-visible print:bg-white print:border-none">
        {/* Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-white border-b border-slate-200 print:hidden shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {entityType === 'SUPPLIER' ? 'Supplier Account Statement' : 'Customer Khata Statement'}
              </h3>
              <p className="text-xs text-slate-500">
                {party?.businessName || party?.supplierName || party?.customerName || 'Account Statement'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange?.(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange?.(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700"
            />
            <button
              onClick={handlePrint}
              disabled={isLoading || !statementData}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 overflow-y-auto print:p-0 print:overflow-visible">
          {isLoading ? (
            <div className="bg-white p-12 rounded-2xl text-center text-slate-400 text-sm">
              Generating account statement...
            </div>
          ) : !statementData ? (
            <div className="bg-white p-12 rounded-2xl text-center text-rose-500 text-sm">
              Unable to load statement data.
            </div>
          ) : (
            <div id="account-statement-doc" className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-xs text-slate-800 print:shadow-none print:border-none print:p-4">
              <style>{`
                @media print {
                  @page { size: A4 portrait; margin: 12mm; }
                  body * { visibility: hidden !important; }
                  #account-statement-doc, #account-statement-doc * { visibility: visible !important; }
                  #account-statement-doc { position: absolute; left: 0; top: 0; width: 100% !important; }
                }
              `}</style>

              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-5">
                <div>
                  <h1 className="text-xl font-black text-slate-900 uppercase tracking-wide">
                    {business.businessName || 'Business Account Statement'}
                  </h1>
                  {business.address && <p className="text-slate-600 mt-0.5">{business.address}</p>}
                  <p className="text-slate-600">
                    {business.phone && `Ph: ${business.phone}`}
                    {business.email && ` | ${business.email}`}
                  </p>
                  {business.gstin && <p className="font-mono font-bold text-slate-800 mt-0.5">GSTIN: {business.gstin}</p>}
                </div>
                <div className="text-right">
                  <div className="text-sm font-extrabold uppercase tracking-wider text-brand-600">
                    {entityType === 'SUPPLIER' ? 'Supplier Statement' : 'Customer Statement'}
                  </div>
                  <div className="text-slate-500 mt-1">
                    Generated: {new Date().toLocaleDateString('en-IN')}
                  </div>
                  <div className="text-slate-600 font-semibold mt-0.5">
                    Period: {startDate || 'Beginning'} to {endDate || 'Today'}
                  </div>
                </div>
              </div>

              {/* Party & Balance Summary */}
              <div className="grid grid-cols-2 gap-6 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {entityType === 'SUPPLIER' ? 'Supplier Account' : 'Customer Account'}
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {party?.supplierName || party?.customerName}
                  </div>
                  {party?.businessName && <div className="text-slate-700 font-medium">{party.businessName}</div>}
                  <div className="text-slate-600 font-mono">Mobile: {party?.mobileNumber}</div>
                  {party?.gstin && <div className="text-slate-600 font-mono">GSTIN: {party.gstin}</div>}
                  {party?.address && <div className="text-slate-500">{party.address}</div>}
                </div>

                <div className="space-y-1.5 text-right">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Opening Balance:</span>
                    <span className="font-mono font-semibold">₹{Number(summary.periodOpeningBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                  {entityType === 'SUPPLIER' ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Total Purchases:</span>
                        <span className="font-mono font-semibold">₹{Number(summary.totalPurchases || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Payments Made:</span>
                        <span className="font-mono font-semibold text-emerald-700">- ₹{Number(summary.totalPaymentsMade || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Purchase Returns:</span>
                        <span className="font-mono font-semibold">- ₹{Number(summary.totalPurchaseReturns || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Credit Sales / Invoices:</span>
                        <span className="font-mono font-semibold">₹{Number(summary.totalCreditSales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Payments Received:</span>
                        <span className="font-mono font-semibold text-emerald-700">- ₹{Number(summary.totalPaymentsReceived || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Credit Notes:</span>
                        <span className="font-mono font-semibold">- ₹{Number(summary.totalCreditNotes || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-slate-300 text-sm font-black text-slate-900">
                    <span>Closing Outstanding:</span>
                    <span className="font-mono">₹{Number(summary.closingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              {/* Ledger Table */}
              <table className="w-full text-left border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-[10px] font-bold uppercase text-slate-600 border-b border-slate-300">
                    <th className="py-2 px-3 border-r border-slate-200">Date</th>
                    <th className="py-2 px-3 border-r border-slate-200">Txn #</th>
                    <th className="py-2 px-3 border-r border-slate-200">Description</th>
                    <th className="py-2 px-3 border-r border-slate-200 text-right">Debit (₹)</th>
                    <th className="py-2 px-3 border-r border-slate-200 text-right">Credit (₹)</th>
                    <th className="py-2 px-3 text-right">Balance (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ledger.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-slate-400">
                        No transactions in the selected period.
                      </td>
                    </tr>
                  ) : (
                    ledger.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 border-r border-slate-100 whitespace-nowrap">
                          {new Date(row.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100 font-mono font-semibold">
                          {row.transactionNumber}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100">
                          {row.description}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100 text-right font-mono">
                          {row.debit > 0 ? Number(row.debit).toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-100 text-right font-mono text-emerald-700">
                          {row.credit > 0 ? Number(row.credit).toFixed(2) : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          ₹{Number(row.runningBalance).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="mt-6 pt-3 border-t border-slate-200 flex justify-between text-[10px] text-slate-400">
                <span>Computer-generated statement. Verify discrepancies within 7 days.</span>
                <span>{business.businessName || 'Fruition Innovix Billing'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default StatementModal;
