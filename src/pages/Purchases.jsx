import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, Plus, Search, Calendar, FileText, 
  Eye, XCircle, AlertTriangle, ArrowUpDown, Filter, 
  X, Check, Building2, Download
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPurchases, cancelPurchase, getPurchase } from '../services/purchaseService';

const Purchases = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [cancellingPurchase, setCancellingPurchase] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['purchases', page, search, startDate, endDate],
    queryFn: () => getPurchases(page, 10, search, startDate, endDate),
    keepPreviousData: true
  });

  const purchases = data?.data?.purchases || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;
  const totalSpent = data?.data?.totalSpent || 0;

  // Single purchase query for detail view
  const { data: detailData, isLoading: isDetailLoading } = useQuery({
    queryKey: ['purchase', selectedPurchaseId],
    queryFn: () => getPurchase(selectedPurchaseId),
    enabled: !!selectedPurchaseId
  });

  const purchaseDetail = detailData?.data?.purchase;

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => cancelPurchase(id, reason),
    onSuccess: () => {
      toast.success('Purchase cancelled and inventory reversed successfully');
      queryClient.invalidateQueries(['purchases']);
      setCancellingPurchase(null);
      setCancelReason('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to cancel purchase');
    }
  });

  const handleCancelSubmit = (e) => {
    e.preventDefault();
    if (!cancellingPurchase) return;
    cancelMutation.mutate({ id: cancellingPurchase.id, reason: cancelReason });
  };

  const openDetails = (id) => {
    setSelectedPurchaseId(id);
    setIsDetailModalOpen(true);
  };

  const handleExportCSV = () => {
    if (purchases.length === 0) {
      toast.error('No purchases to export');
      return;
    }

    const headers = ['Purchase No', 'Date', 'Supplier Name', 'Payment Status', 'Payment Method', 'Items Count', 'Total Amount (INR)'];
    const rows = purchases.map(p => [
      p.purchaseNumber,
      new Date(p.purchaseDate).toLocaleDateString(),
      `"${p.supplierName}"`,
      p.paymentStatus,
      p.paymentMethod || 'Cash',
      p.items?.length || 0,
      p.totalAmount
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Purchases_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-7 h-7 text-brand-600" />
            Purchase Management
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Record incoming stock, manage supplier purchases, and track inward inventory.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-medium transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          <Link
            to="/purchases/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium shadow-sm transition-all shadow-brand-600/20 active:scale-95"
          >
            <Plus className="w-5 h-5" />
            Record Purchase
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Purchases</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{total}</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Inward Value</div>
            <div className="text-2xl font-extrabold text-brand-600 mt-1">
              ₹{totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Suppliers</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {new Set(purchases.map(p => p.supplierName)).size}
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-gold-50 flex items-center justify-center text-gold-600">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search purchase # or supplier..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
          </div>
          {(startDate || endDate || search) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setSearch('');
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Purchase No</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Total (₹)</th>
                <th className="py-3 px-4 text-right">Paid / Due</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    Loading purchases...
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No purchase entries found. Click "Record Purchase" to add an inward shipment.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-brand-700 bg-brand-50/70 px-2 py-0.5 rounded-md border border-brand-200 text-xs inline-block">
                        {p.purchaseNumber}
                      </div>
                      {p.supplierInvoiceNumber && (
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">Ref: {p.supplierInvoiceNumber}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {p.supplierId ? (
                        <Link to={`/suppliers/${p.supplierId}`} className="font-semibold text-slate-900 hover:text-brand-600">
                          {p.supplierName}
                        </Link>
                      ) : (
                        <div className="font-semibold text-slate-900">{p.supplierName}</div>
                      )}
                      {p.notes && <div className="text-xs text-slate-400 truncate max-w-xs">{p.notes}</div>}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">
                      {new Date(p.purchaseDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {p.paymentStatus === 'CANCELLED' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          Cancelled
                        </span>
                      ) : p.paymentStatus === 'PAID' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Paid
                        </span>
                      ) : p.paymentStatus === 'PARTIALLY_PAID' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Partially Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          Unpaid
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900 font-mono">
                      ₹{parseFloat(p.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-mono">
                      <div className="text-emerald-700">Paid: ₹{parseFloat(p.paidAmount || 0).toFixed(2)}</div>
                      {parseFloat(p.outstandingAmount || 0) > 0 && (
                        <div className="text-rose-600 font-bold">Due: ₹{parseFloat(p.outstandingAmount).toFixed(2)}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openDetails(p.id)}
                          title="View Purchase Details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {p.paymentStatus !== 'CANCELLED' && (
                          <button
                            onClick={() => setCancellingPurchase(p)}
                            title="Cancel Purchase & Reverse Stock"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 disabled:opacity-50 hover:bg-slate-50"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 disabled:opacity-50 hover:bg-slate-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Purchase Details Modal */}
      {isDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 font-mono">
                    {purchaseDetail?.purchaseNumber || 'Purchase Entry'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Supplier: <span className="font-semibold text-slate-700">{purchaseDetail?.supplierName}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setSelectedPurchaseId(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {isDetailLoading ? (
                <div className="py-12 text-center text-slate-400">Loading purchase details...</div>
              ) : !purchaseDetail ? (
                <div className="py-12 text-center text-slate-400">Purchase record not found.</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 block font-medium">Date</span>
                      <span className="font-semibold text-slate-800">
                        {new Date(purchaseDetail.purchaseDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Status</span>
                      <span className="font-bold text-slate-800">{purchaseDetail.paymentStatus}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Payment Mode</span>
                      <span className="font-semibold text-slate-800">{purchaseDetail.paymentMethod || 'Cash'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-medium">Total Items</span>
                      <span className="font-bold text-brand-600">{purchaseDetail.items?.length || 0}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Itemized Inward Stock
                    </h3>
                    <div className="border border-slate-100 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                          <tr>
                            <th className="p-2.5">Product</th>
                            <th className="p-2.5 text-center">Quantity</th>
                            <th className="p-2.5 text-right">Purchase Rate</th>
                            <th className="p-2.5 text-right">Line Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {purchaseDetail.items?.map((it, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="p-2.5">
                                <div className="font-semibold text-slate-800">
                                  {it.product?.productName || 'Product'}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono">
                                  {it.product?.productCode}
                                </div>
                              </td>
                              <td className="p-2.5 text-center font-bold text-slate-800">
                                {it.quantity} {it.product?.unit || 'Pcs'}
                              </td>
                              <td className="p-2.5 text-right text-slate-700 font-mono">
                                ₹{parseFloat(it.purchasePrice).toFixed(2)}
                              </td>
                              <td className="p-2.5 text-right font-bold text-slate-900 font-mono">
                                ₹{parseFloat(it.totalAmount).toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary Totals */}
                  <div className="flex flex-col items-end space-y-1.5 pt-2 text-xs border-t border-slate-100">
                    <div className="flex justify-between w-48 text-slate-500">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        ₹{parseFloat(purchaseDetail.subtotal || 0).toFixed(2)}
                      </span>
                    </div>
                    {parseFloat(purchaseDetail.discount || 0) > 0 && (
                      <div className="flex justify-between w-48 text-red-500">
                        <span>Discount:</span>
                        <span className="font-semibold font-mono">
                          -₹{parseFloat(purchaseDetail.discount).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {parseFloat(purchaseDetail.taxAmount || 0) > 0 && (
                      <div className="flex justify-between w-48 text-slate-500">
                        <span>Tax:</span>
                        <span className="font-semibold text-slate-800 font-mono">
                          +₹{parseFloat(purchaseDetail.taxAmount).toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between w-48 text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                      <span>Total:</span>
                      <span className="text-brand-600 font-mono">
                        ₹{parseFloat(purchaseDetail.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Purchase Confirmation Modal */}
      {cancellingPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 p-5 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Cancel Purchase #{cancellingPurchase.purchaseNumber}?
                </h2>
                <p className="text-xs text-red-600 font-medium">
                  This will deduct the received quantities from current stock!
                </p>
              </div>
            </div>
            <form onSubmit={handleCancelSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Reason for Cancellation
                </label>
                <textarea
                  rows="3"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Returned to supplier / wrong invoice entry"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setCancellingPurchase(null);
                    setCancelReason('');
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Keep Purchase
                </button>
                <button
                  type="submit"
                  disabled={cancelMutation.isPending}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-50"
                >
                  {cancelMutation.isPending ? 'Reversing...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;
