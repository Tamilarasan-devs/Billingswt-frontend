import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getBusinessProfile } from '../services/businessService';
import { numberToWords } from '../utils/numberToWords';

const A4TaxInvoice = ({ invoice }) => {
  const { data: profileData } = useQuery({
    queryKey: ['business-profile'],
    queryFn: getBusinessProfile,
  });

  const profile = profileData?.data || {};

  if (!invoice) return null;

  const isGst = Boolean(invoice.isGstInvoice);
  const items = invoice.items || [];
  const taxSnapshot = invoice.taxCalculationSnapshot || {};

  const sellerName = profile.businessName || 'Business Enterprise';
  const sellerAddress = profile.address || '';
  const sellerPhone = profile.phone || '';
  const sellerEmail = profile.email || '';
  const sellerGstin = invoice.sellerGstinSnapshot || profile.gstin || '';
  const sellerState = profile.state || 'Karnataka';
  const sellerStateCode = profile.stateCode || (sellerGstin ? sellerGstin.slice(0, 2) : '29');

  const customerName = invoice.customerName || 'Walk-in Customer';
  const customerMobile = invoice.customerMobile || '';
  const customerAddress = invoice.customer?.address || '';
  const buyerGstin = invoice.buyerGstinSnapshot || invoice.customer?.gstin || '';
  const placeOfSupply = invoice.placeOfSupply || sellerState;

  const grandTotalNum = parseFloat(invoice.grandTotal || 0);
  const amountInWords = numberToWords(grandTotalNum);

  const isInterState = parseFloat(invoice.igstAmount || 0) > 0;

  return (
    <div id="a4-tax-invoice" className="bg-white p-8 w-full max-w-[210mm] min-h-[297mm] mx-auto text-slate-800 text-xs shadow-md border border-slate-200 print:shadow-none print:border-none print:p-4 print:max-w-full">
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body * {
            visibility: hidden !important;
          }
          #a4-tax-invoice, #a4-tax-invoice * {
            visibility: visible !important;
          }
          #a4-tax-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Title Banner */}
      <div className="text-center pb-3 border-b-2 border-slate-900 mb-4">
        <h1 className="text-xl font-extrabold tracking-wider uppercase text-slate-900">
          {isGst ? 'TAX INVOICE' : 'RETAIL INVOICE'}
        </h1>
        <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
          {isGst ? 'Issued under Section 31 of Central Goods and Services Tax Act, 2017' : 'Standard Sale Bill'}
        </p>
      </div>

      {/* Header Info Grid: Seller & Invoice Metadata */}
      <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-200 text-xs">
        {/* Left: Seller Information */}
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-slate-900 leading-tight">{sellerName}</h2>
          {profile.tagline && <p className="text-[11px] text-slate-500 italic">{profile.tagline}</p>}
          {sellerAddress && <p className="text-slate-600">{sellerAddress}</p>}
          <div className="text-slate-600 pt-0.5 space-y-0.5">
            {sellerPhone && <p><span className="font-semibold text-slate-700">Phone:</span> {sellerPhone}</p>}
            {sellerEmail && <p><span className="font-semibold text-slate-700">Email:</span> {sellerEmail}</p>}
          </div>
          {sellerGstin && (
            <div className="pt-1">
              <span className="font-bold text-slate-900">GSTIN: </span>
              <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                {sellerGstin}
              </span>
            </div>
          )}
          <p className="text-[11px] text-slate-600">
            <span className="font-semibold text-slate-700">State:</span> {sellerState} ({sellerStateCode})
          </p>
        </div>

        {/* Right: Invoice Metadata */}
        <div className="flex flex-col items-end justify-between text-right">
          <div className="space-y-1">
            <div className="flex justify-end items-center gap-2">
              <span className="text-slate-500 font-bold uppercase text-[11px]">Invoice No:</span>
              <span className="font-mono font-extrabold text-base text-slate-900 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                {invoice.invoiceNumber}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold">Date: </span>
              <span className="font-bold text-slate-800">
                {new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold">Time: </span>
              <span className="text-slate-700 font-mono">
                {new Date(invoice.invoiceDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold">Place of Supply: </span>
              <span className="font-bold text-slate-800">{placeOfSupply}</span>
            </div>
            <div>
              <span className="text-slate-500 font-semibold">Payment Mode: </span>
              <span className="font-bold text-slate-800 capitalize">{invoice.paymentMode || 'Cash'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Buyer (Billed To) Details */}
      <div className="my-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
          Billed To (Customer Details)
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="font-bold text-slate-900 text-sm block">{customerName}</span>
            {customerMobile && <p className="text-slate-600 font-mono mt-0.5">Mob: {customerMobile}</p>}
            {customerAddress && <p className="text-slate-600 mt-0.5">{customerAddress}</p>}
          </div>
          <div className="text-right space-y-0.5">
            {buyerGstin ? (
              <div>
                <span className="font-semibold text-slate-500">Buyer GSTIN: </span>
                <span className="font-mono font-bold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  {buyerGstin}
                </span>
              </div>
            ) : (
              <span className="text-slate-400 italic">Unregistered Consumer</span>
            )}
            <p className="text-slate-600">
              <span className="font-semibold text-slate-500">State: </span>{placeOfSupply}
            </p>
          </div>
        </div>
      </div>

      {/* Itemized Table */}
      <div className="border border-slate-300 rounded-xl overflow-hidden mb-4">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
            <tr>
              <th className="p-2 w-7 text-center">#</th>
              <th className="p-2">Item Description</th>
              {isGst && <th className="p-2 w-16 text-center">HSN</th>}
              <th className="p-2 w-16 text-center">Qty</th>
              <th className="p-2 w-20 text-right">Rate</th>
              {isGst && <th className="p-2 w-20 text-right">Taxable</th>}
              {isGst && !isInterState && (
                <>
                  <th className="p-2 w-16 text-right">CGST</th>
                  <th className="p-2 w-16 text-right">SGST</th>
                </>
              )}
              {isGst && isInterState && (
                <th className="p-2 w-20 text-right">IGST</th>
              )}
              <th className="p-2 w-24 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {items.map((it, idx) => {
              const productName = it.product?.productName || it.productName || 'Item';
              const pCode = it.product?.productCode ? ` (${it.product.productCode})` : '';
              const hsn = it.hsnCode || it.product?.hsnCode || '—';
              const rate = parseFloat(it.unitPrice || 0);
              const qty = parseFloat(it.quantity || 0);
              const unit = it.product?.unit || 'Pcs';
              const taxable = parseFloat(it.taxableAmount || (rate * qty));
              const cgst = parseFloat(it.cgstAmount || 0);
              const sgst = parseFloat(it.sgstAmount || 0);
              const igst = parseFloat(it.igstAmount || 0);
              const lineTotal = parseFloat(it.subTotal || (rate * qty));

              return (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="p-2 text-center font-bold text-slate-400">{idx + 1}</td>
                  <td className="p-2">
                    <span className="font-bold text-slate-800">{productName}</span>
                    <span className="text-slate-400 font-mono text-[10px]">{pCode}</span>
                  </td>
                  {isGst && <td className="p-2 text-center font-mono text-slate-600">{hsn}</td>}
                  <td className="p-2 text-center font-semibold text-slate-800">
                    {qty} <span className="text-[10px] text-slate-500">{unit}</span>
                  </td>
                  <td className="p-2 text-right font-mono text-slate-700">₹{rate.toFixed(2)}</td>
                  {isGst && <td className="p-2 text-right font-mono text-slate-700">₹{taxable.toFixed(2)}</td>}
                  {isGst && !isInterState && (
                    <>
                      <td className="p-2 text-right font-mono text-slate-700">
                        ₹{cgst.toFixed(2)}
                        <span className="block text-[9px] text-slate-400">({it.cgstRate || (it.gstRate / 2)}%)</span>
                      </td>
                      <td className="p-2 text-right font-mono text-slate-700">
                        ₹{sgst.toFixed(2)}
                        <span className="block text-[9px] text-slate-400">({it.sgstRate || (it.gstRate / 2)}%)</span>
                      </td>
                    </>
                  )}
                  {isGst && isInterState && (
                    <td className="p-2 text-right font-mono text-slate-700">
                      ₹{igst.toFixed(2)}
                      <span className="block text-[9px] text-slate-400">({it.igstRate || it.gstRate}%)</span>
                    </td>
                  )}
                  <td className="p-2 text-right font-bold font-mono text-slate-900">₹{lineTotal.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary Section (Tax breakdown & Grand Total) */}
      <div className="grid grid-cols-12 gap-4 pb-4">
        {/* Left: Amount in Words & Notes (7 cols) */}
        <div className="col-span-7 space-y-3">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Amount Chargeable (in words):
            </span>
            <span className="font-bold text-slate-900 text-xs mt-0.5 block leading-relaxed">
              {amountInWords}
            </span>
          </div>

          {/* Tax Summary Table for GST Invoices */}
          {isGst && (
            <div className="border border-slate-200 rounded-xl overflow-hidden text-[10px]">
              <table className="w-full text-left">
                <thead className="bg-slate-100 font-bold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-1.5 text-center">Tax Type</th>
                    <th className="p-1.5 text-right">Taxable Value</th>
                    <th className="p-1.5 text-right">Tax Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {!isInterState ? (
                    <>
                      <tr>
                        <td className="p-1.5 font-sans font-medium text-center">CGST</td>
                        <td className="p-1.5 text-right">₹{parseFloat(invoice.taxableAmount || 0).toFixed(2)}</td>
                        <td className="p-1.5 text-right font-bold">₹{parseFloat(invoice.cgstAmount || 0).toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 font-sans font-medium text-center">SGST</td>
                        <td className="p-1.5 text-right">₹{parseFloat(invoice.taxableAmount || 0).toFixed(2)}</td>
                        <td className="p-1.5 text-right font-bold">₹{parseFloat(invoice.sgstAmount || 0).toFixed(2)}</td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td className="p-1.5 font-sans font-medium text-center">IGST</td>
                      <td className="p-1.5 text-right">₹{parseFloat(invoice.taxableAmount || 0).toFixed(2)}</td>
                      <td className="p-1.5 text-right font-bold">₹{parseFloat(invoice.igstAmount || 0).toFixed(2)}</td>
                    </tr>
                  )}
                  <tr className="bg-slate-50 font-bold">
                    <td className="p-1.5 font-sans text-center">Total Tax</td>
                    <td className="p-1.5 text-right">₹{parseFloat(invoice.taxableAmount || 0).toFixed(2)}</td>
                    <td className="p-1.5 text-right text-brand-700">₹{parseFloat(invoice.totalTaxAmount || 0).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {invoice.notes && (
            <p className="text-[11px] text-slate-500 italic">
              <span className="font-semibold text-slate-600 not-italic">Notes: </span>
              {invoice.notes}
            </p>
          )}
        </div>

        {/* Right: Totals Calculation (5 cols) */}
        <div className="col-span-5 flex flex-col justify-between">
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Gross Subtotal:</span>
              <span className="font-mono font-semibold text-slate-800">
                ₹{(parseFloat(invoice.grandTotal || 0) + parseFloat(invoice.discount || 0) - parseFloat(invoice.totalTaxAmount || 0)).toFixed(2)}
              </span>
            </div>

            {parseFloat(invoice.discount || 0) > 0 && (
              <div className="flex justify-between text-rose-600">
                <span>Discount:</span>
                <span className="font-mono font-semibold">
                  -₹{parseFloat(invoice.discount).toFixed(2)}
                </span>
              </div>
            )}

            {isGst && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Value:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    ₹{parseFloat(invoice.taxableAmount || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total GST ({isInterState ? 'IGST' : 'CGST+SGST'}):</span>
                  <span className="font-mono font-semibold text-slate-800">
                    +₹{parseFloat(invoice.totalTaxAmount || 0).toFixed(2)}
                  </span>
                </div>
              </>
            )}

            <div className="pt-2 border-t-2 border-slate-900 flex justify-between items-center text-sm font-extrabold text-slate-900">
              <span>Grand Total:</span>
              <span className="font-mono text-lg text-brand-700">
                ₹{grandTotalNum.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Terms & Signature */}
      <div className="pt-6 border-t border-slate-200 mt-auto grid grid-cols-2 gap-4 text-[10px] text-slate-500">
        <div>
          <span className="font-bold text-slate-700 uppercase block mb-0.5">Terms & Conditions:</span>
          <p>{profile.termsAndConditions || 'Goods once sold cannot be taken back or exchanged. Interest @ 18% p.a. will be charged if bill is not paid on presentation.'}</p>
          {profile.footerMessage && <p className="mt-1 font-semibold text-slate-600">{profile.footerMessage}</p>}
        </div>
        <div className="flex flex-col items-end justify-end text-right">
          <div className="border-t border-slate-400 w-48 pt-1 text-center font-bold text-slate-700">
            For {sellerName}
            <span className="block text-[9px] font-normal text-slate-400 mt-6">Authorized Signatory</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default A4TaxInvoice;
