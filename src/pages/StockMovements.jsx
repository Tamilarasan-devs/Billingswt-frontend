import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Package, ArrowDownRight, ArrowUpRight, AlertTriangle, 
  Filter, Calendar, Search, RefreshCw, Plus, Minus, 
  FileText, Check, X, ShieldAlert, Layers
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getStockMovements, getStockSummary, adjustStock } from '../services/stockService';
import { getProducts } from '../services/productService';

const StockMovements = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [movementType, setMovementType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Adjust stock modal state
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustData, setAdjustData] = useState({
    productId: '',
    adjustmentType: 'INCREASE',
    quantity: 1,
    reason: ''
  });

  // Query summary
  const { data: summaryData } = useQuery({
    queryKey: ['stock-summary'],
    queryFn: getStockSummary
  });
  const summary = summaryData?.data?.summary;

  // Query movements
  const { data: movementsData, isLoading } = useQuery({
    queryKey: ['stock-movements', page, movementType, startDate, endDate],
    queryFn: () => getStockMovements({ page, limit: 15, movementType, startDate, endDate }),
    keepPreviousData: true
  });

  const movements = movementsData?.data?.movements || [];
  const total = movementsData?.data?.total || 0;
  const totalPages = movementsData?.data?.totalPages || 1;

  // Query products for dropdown
  const { data: productsData } = useQuery({
    queryKey: ['products-for-adjust'],
    queryFn: () => getProducts(1, 1000, ''),
    enabled: isAdjustModalOpen
  });
  const availableProducts = productsData?.data?.products || [];

  // Adjust mutation
  const adjustMutation = useMutation({
    mutationFn: adjustStock,
    onSuccess: () => {
      toast.success('Stock adjusted successfully');
      queryClient.invalidateQueries(['stock-movements']);
      queryClient.invalidateQueries(['stock-summary']);
      queryClient.invalidateQueries(['products']);
      closeAdjustModal();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to adjust stock');
    }
  });

  const openAdjustModal = () => {
    setAdjustData({
      productId: '',
      adjustmentType: 'INCREASE',
      quantity: 1,
      reason: ''
    });
    setIsAdjustModalOpen(true);
  };

  const closeAdjustModal = () => {
    setIsAdjustModalOpen(false);
  };

  const handleAdjustSubmit = (e) => {
    e.preventDefault();
    if (!adjustData.productId) {
      toast.error('Please select a product');
      return;
    }
    if (adjustData.quantity <= 0) {
      toast.error('Quantity must be greater than zero');
      return;
    }

    adjustMutation.mutate(adjustData);
  };

  const getMovementBadge = (type) => {
    switch (type) {
      case 'PURCHASE_IN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ArrowDownRight className="w-3 h-3" /> Purchase In
          </span>
        );
      case 'SALE_OUT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200">
            <ArrowUpRight className="w-3 h-3" /> Sale Out
          </span>
        );
      case 'MANUAL_IN':
      case 'INCREASE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Plus className="w-3 h-3" /> Manual In
          </span>
        );
      case 'MANUAL_OUT':
      case 'DECREASE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200">
            <Minus className="w-3 h-3" /> Manual Out
          </span>
        );
      case 'DAMAGE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldAlert className="w-3 h-3" /> Damaged
          </span>
        );
      case 'LOST':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <AlertTriangle className="w-3 h-3" /> Lost / Stolen
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            <AlertTriangle className="w-3 h-3" /> Expired
          </span>
        );
      case 'CUSTOMER_RETURN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gold-50 text-gold-700 border border-gold-200">
            <RefreshCw className="w-3 h-3" /> Customer Return
          </span>
        );
      case 'PURCHASE_RETURN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <RefreshCw className="w-3 h-3" /> Purchase Return
          </span>
        );
      case 'OPENING_STOCK':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
            <Package className="w-3 h-3" /> Opening Stock
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {type}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="w-7 h-7 text-brand-600" />
            Stock & Inventory Movements
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Audit trail of all inward, outward, and manual inventory adjustments.
          </p>
        </div>
        <button
          onClick={openAdjustModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium shadow-sm transition-all shadow-brand-600/20 active:scale-95"
        >
          <RefreshCw className="w-4 h-4" />
          Adjust Stock
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Stock Units</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {summary?.totalStockUnits?.toLocaleString('en-IN') || 0}
          </div>
          <div className="text-xs text-slate-400 mt-1">Across {summary?.totalProducts || 0} products</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Valuation (Purchase)</div>
          <div className="text-2xl font-extrabold text-brand-600 mt-1">
            ₹{summary?.stockValueAtPurchase?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
          </div>
          <div className="text-xs text-slate-400 mt-1">Cost basis inventory</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Valuation (Retail)</div>
          <div className="text-2xl font-extrabold text-gold-600 mt-1">
            ₹{summary?.stockValueAtSelling?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
          </div>
          <div className="text-xs text-slate-400 mt-1">Potential sales revenue</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Low Stock Warning</div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 flex items-center gap-2">
            {summary?.lowStockCount || 0}
            <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
              {summary?.outOfStockCount || 0} OOS
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-1">Needs replenishment</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={movementType}
            onChange={(e) => {
              setMovementType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
          >
            <option value="">All Movement Types</option>
            <option value="PURCHASE_IN">Purchase In (Inward)</option>
            <option value="SALE_OUT">Sale Out (Billing)</option>
            <option value="MANUAL_IN">Manual In (Adjustment)</option>
            <option value="MANUAL_OUT">Manual Out (Reduction)</option>
            <option value="DAMAGE">Damaged Goods</option>
            <option value="LOST">Lost / Missing</option>
            <option value="EXPIRED">Expired Goods</option>
            <option value="CUSTOMER_RETURN">Customer Return</option>
            <option value="PURCHASE_RETURN">Purchase Return</option>
            <option value="OPENING_STOCK">Opening Stock</option>
          </select>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
            <span>to</span>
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

          {(movementType || startDate || endDate) && (
            <button
              onClick={() => {
                setMovementType('');
                setStartDate('');
                setEndDate('');
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              Reset
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Logs: <span className="font-bold text-slate-800">{total}</span>
        </div>
      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-center">Change Qty</th>
                <th className="py-3 px-4 text-center">Stock Transition</th>
                <th className="py-3 px-4 text-right">Cost Basis</th>
                <th className="py-3 px-4">Reason / Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    Loading stock audit ledger...
                  </td>
                </tr>
              ) : movements.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No stock movements logged yet.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {m.product?.productName || 'Unknown Product'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {m.product?.sku ? `SKU: ${m.product.sku}` : m.product?.productCode}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {getMovementBadge(m.movementType)}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-sm">
                      {['PURCHASE_IN', 'MANUAL_IN', 'INCREASE', 'CUSTOMER_RETURN', 'OPENING_STOCK'].includes(m.movementType) ? (
                        <span className="text-emerald-600">+{m.quantity}</span>
                      ) : (
                        <span className="text-rose-600">-{m.quantity}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      <span className="text-slate-400">{m.previousStock}</span>
                      <span className="mx-1 text-slate-300">→</span>
                      <span className="font-bold text-slate-800">{m.newStock}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {m.totalCost ? (
                        <div>
                          <span className="font-bold text-slate-800">
                            ₹{parseFloat(m.totalCost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                          {m.unitCost && (
                            <div className="text-[10px] text-slate-400">
                              @ ₹{parseFloat(m.unitCost).toFixed(2)}/u
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm truncate">
                      {m.notes || m.reason || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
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

      {/* Adjust Stock Modal */}
      {isAdjustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-brand-600" />
                Manual Stock Adjustment
              </h2>
              <button
                onClick={closeAdjustModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Product *
                </label>
                <select
                  required
                  value={adjustData.productId}
                  onChange={(e) => setAdjustData({ ...adjustData, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                >
                  <option value="">-- Choose Product --</option>
                  {availableProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName} ({p.productCode}) - Stock: {p.stockQuantity} {p.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Adjustment Type *
                </label>
                <select
                  value={adjustData.adjustmentType}
                  onChange={(e) => setAdjustData({ ...adjustData, adjustmentType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                >
                  <option value="INCREASE">Stock Increase (Found / Surplus)</option>
                  <option value="DECREASE">Stock Decrease (Audit Correction)</option>
                  <option value="DAMAGE">Damaged Stock (Write-off)</option>
                  <option value="LOST">Lost / Stolen (Write-off)</option>
                  <option value="EXPIRED">Expired Inventory (Write-off)</option>
                  <option value="OPENING_CORRECTION">Opening Stock Correction</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Adjustment Quantity *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={adjustData.quantity}
                  onChange={(e) => setAdjustData({ ...adjustData, quantity: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                />
              </div>

              {/* Live Preview Calculation */}
              {adjustData.productId && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                  {(() => {
                    const sel = availableProducts.find((p) => String(p.id) === String(adjustData.productId));
                    const current = parseFloat(sel?.stockQuantity || 0);
                    const qty = parseFloat(adjustData.quantity || 0);
                    const isInward = ['INCREASE', 'OPENING_CORRECTION'].includes(adjustData.adjustmentType);
                    const projected = isInward ? (current + qty) : (current - qty);
                    const isDeficit = !isInward && qty > current;

                    return (
                      <>
                        <div className="flex justify-between text-slate-500">
                          <span>Current Recorded Stock:</span>
                          <span className="font-semibold text-slate-800">{current} {sel?.unit}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Adjustment Change:</span>
                          <span className={isInward ? 'font-bold text-emerald-600' : 'font-bold text-rose-600'}>
                            {isInward ? `+${qty}` : `-${qty}`} {sel?.unit}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold border-t border-slate-200 pt-1 text-slate-900">
                          <span>Projected New Stock:</span>
                          <span className={projected < 0 ? 'text-rose-600' : 'text-brand-600'}>
                            {projected.toFixed(2)} {sel?.unit}
                          </span>
                        </div>
                        {isDeficit && (
                          <div className="text-[11px] text-amber-600 font-medium pt-1">
                            ⚠️ Note: Adjustment exceeds currently recorded on-hand quantity.
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Reason / Notes *
                </label>
                <textarea
                  rows="2"
                  required
                  value={adjustData.reason}
                  onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })}
                  placeholder="e.g. Broken in warehouse, physical audit difference"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeAdjustModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustMutation.isPending}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50"
                >
                  {adjustMutation.isPending ? 'Adjusting...' : 'Save Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockMovements;
