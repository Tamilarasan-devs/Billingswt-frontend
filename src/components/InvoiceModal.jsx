import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FileText, Receipt, Check } from 'lucide-react';
import ThermalReceipt from './ThermalReceipt';
import A4TaxInvoice from './A4TaxInvoice';

const InvoiceModal = ({ isOpen, onClose, invoice }) => {
  const [printFormat, setPrintFormat] = useState('a4'); // 'a4' or 'thermal'

  useEffect(() => {
    if (invoice?.isGstInvoice) {
      setPrintFormat('a4');
    } else {
      setPrintFormat('thermal');
    }
  }, [invoice]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 print:p-0 print:static print:z-0">
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity print:hidden" 
        onClick={onClose}
      />
      
      <div className={`bg-slate-100 rounded-3xl shadow-2xl w-full ${printFormat === 'a4' ? 'max-w-4xl' : 'max-w-xl'} max-h-[94vh] flex flex-col relative z-10 animate-fade-in overflow-hidden border border-slate-200 print:shadow-none print:w-full print:max-w-full print:h-auto print:overflow-visible print:bg-white print:border-none transition-all duration-200`}>
        {/* Header - Hidden on Print */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-6 py-4 bg-white border-b border-slate-200/80 print:hidden shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-xl font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 leading-tight">
                {invoice.isGstInvoice ? 'Tax Invoice' : 'Invoice Receipt'}
              </h3>
              <p className="text-[11px] font-mono text-slate-500 font-semibold">{invoice.invoiceNumber}</p>
            </div>
          </div>

          {/* Format Switcher */}
          <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  printFormat === 'a4' 
                    ? 'bg-white text-brand-700 shadow-sm font-bold' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 Tax Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('thermal')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  printFormat === 'thermal' 
                    ? 'bg-white text-brand-700 shadow-sm font-bold' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>4" Thermal</span>
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-all font-bold text-xs shadow-sm hover:shadow"
            >
              <Printer className="w-4 h-4 stroke-[2.5]" />
              <span>Print</span>
            </button>
            <button 
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-xl transition-colors"
              title="Close Modal"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
        
        {/* Printable Content Area */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto flex justify-center print:overflow-visible print:p-0 print:block bg-slate-100/80 print:bg-white">
          <div className="w-full flex justify-center">
            {printFormat === 'a4' ? (
              <A4TaxInvoice invoice={invoice} />
            ) : (
              <ThermalReceipt invoice={invoice} />
            )}
          </div>
        </div>

        {/* Modal Footer (Hidden in Print) */}
        <div className="px-6 py-3 bg-white border-t border-slate-200/80 print:hidden shrink-0 flex items-center justify-between text-xs font-medium text-slate-500">
          <span>Active Print Format: <strong className="text-slate-800">{printFormat === 'a4' ? 'A4 Paper (GST Statutory Layout)' : '4" Thermal Roll'}</strong></span>
          <button
            onClick={onClose}
            className="text-slate-600 font-bold hover:underline"
          >
            Close Window
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default InvoiceModal;
