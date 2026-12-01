import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { 
  Package, Download, Search, Filter, TrendingUp, AlertTriangle, 
  Layers, DollarSign, ArrowUpRight, ShieldAlert, BarChart3, 
  RotateCcw, CheckCircle2, ChevronRight, ShoppingBag
} from 'lucide-react';
import { 
  getCurrentStockReport, 
  getStockValuationReport, 
  getLowStockReport, 
  getProductProfitabilityReport 
} from '../services/inventoryReportService';

const getInitialDates = () => {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const formatDate = (d) => d.toISOString().split('T')[0];
  return {
    start: formatDate(firstDay),
    end: formatDate(now)
  };
};

const InventoryReports = () => {
  const initial = getInitialDates();
  const [activeTab, setActiveTab] = useState('stock'); // 'stock', 'valuation', 'low-stock', 'profitability'
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState(initial.start);
  const [endDate, setEndDate] = useState(initial.end);
  const [page, setPage] = useState(1);

  // Queries
  const { data: currentStockData, isLoading: isStockLoading } = useQuery({
    queryKey: ['reportCurrentStock', page, search, categoryFilter],
    queryFn: () => getCurrentStockReport({ page, limit: 20, search, category: categoryFilter }),
    enabled: activeTab === 'stock'
  });

  const { data: valuationData, isLoading: isValuationLoading } = useQuery({
    queryKey: ['reportStockValuation'],
    queryFn: getStockValuationReport,
    enabled: activeTab === 'valuation'
  });

  const { data: lowStockData, isLoading: isLowStockLoading } = useQuery({
    queryKey: ['reportLowStock', page],
    queryFn: () => getLowStockReport({ page, limit: 20 }),
    enabled: activeTab === 'low-stock'
  });

  const { data: profitabilityData, isLoading: isProfitabilityLoading } = useQuery({
    queryKey: ['reportProductProfitability', page, startDate, endDate],
    queryFn: () => getProductProfitabilityReport({ page, limit: 20, startDate, endDate }),
    enabled: activeTab === 'profitability'
  });

  // CSV Export utility
  const handleExportCSV = () => {
    let filename = `Inventory_Report_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
    let rows = [];

    if (activeTab === 'stock' && currentStockData?.data?.products) {
      rows = [
        ['Current Stock & Inventory Valuation Report'],
        ['Product Name', 'Product Code', 'SKU', 'Category', 'UOM', 'Current Stock', 'Purchase Cost', 'Average Cost (WAC)', 'Selling Price', 'Cost Valuation (INR)', 'Retail Valuation (INR)', 'Stock Status']
      ];
      currentStockData.data.products.forEach(p => {
        rows.push([
          `"${p.productName}"`,
          `"${p.productCode}"`,
          `"${p.sku || p.productCode}"`,
          `"${p.category || 'Uncategorized'}"`,
          p.unit || 'Pcs',
          p.stockQuantity,
          p.purchasePrice,
          p.averageCost,
          p.sellingPrice,
          p.inventoryValueAtCost,
          p.inventoryValueAtSelling,
          p.stockStatus
        ]);
      });
    } else if (activeTab === 'valuation' && valuationData?.data) {
      const v = valuationData.data;
      rows = [
        ['Category-wise Stock Valuation Report (Weighted Average Cost)'],
        [],
        ['Category', 'Product Count', 'Total Stock Units', 'Cost Valuation (INR)', 'Retail Valuation (INR)', 'Potential Gross Profit (INR)', 'Potential Margin (%)']
      ];
      v.categories.forEach(c => {
        rows.push([
          `"${c.category}"`,
          c.productCount,
          c.totalUnits,
          c.costValuation,
          c.retailValuation,
          c.potentialProfit,
          `${c.potentialMargin}%`
        ]);
      });
      rows.push([]);
      rows.push([
        'TOTALS',
        v.summary.totalProducts,
        v.summary.totalUnits,
        v.summary.totalCostValuation,
        v.summary.totalRetailValuation,
        v.summary.potentialProfit,
        `${v.summary.potentialMargin}%`
      ]);
    } else if (activeTab === 'low-stock' && lowStockData?.data?.products) {
      rows = [
        ['Low Stock & Reorder Requirements Report'],
        [],
        ['Product Name', 'SKU', 'Category', 'Current Stock', 'Min Alert Level', 'Suggested Reorder Qty', 'Unit Average Cost', 'Estimated Reorder Cost (INR)', 'Status']
      ];
      lowStockData.data.products.forEach(p => {
        rows.push([
          `"${p.productName}"`,
          `"${p.sku}"`,
          `"${p.category}"`,
          p.stockQuantity,
          p.minimumStockLevel,
          p.reorderQuantity,
          p.averageCost,
          p.estimatedReorderCost,
          p.alertType
        ]);
      });
    } else if (activeTab === 'profitability' && profitabilityData?.data?.products) {
      rows = [
        ['Product Sales & Gross Profitability Report'],
        [`Period: ${startDate} to ${endDate}`],
        [],
        ['Product Name', 'SKU', 'Category', 'Units Sold', 'Sales Revenue (INR)', 'Total COGS (INR)', 'Gross Profit (INR)', 'Gross Margin (%)']
      ];
      profitabilityData.data.products.forEach(p => {
        rows.push([
          `"${p.productName}"`,
          `"${p.sku}"`,
          `"${p.category}"`,
          p.totalQuantitySold,
          p.totalRevenue,
          p.totalCogs,
          p.grossProfit,
          `${p.grossMarginPercent}%`
        ]);
      });
    }

    if (rows.length === 0) return;
    const csvContent = rows.map(r => r.join(',')).join('\n');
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
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-50 text-brand-600 rounded-xl">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">Inventory & Valuation Reports</h1>
              <p className="text-slate-500 text-sm mt-0.5">
                Real-time stock levels, Weighted Average Costing (WAC), low-stock thresholds, and itemized profitability.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50 shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <Link
            to="/stock"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 text-white rounded-xl font-bold text-xs hover:bg-brand-700 shadow-sm shadow-brand-600/20 transition-all"
          >
            <span>Stock Movements & Adjustments</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px overflow-x-auto">
        <button
          onClick={() => { setActiveTab('stock'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'stock'
              ? 'border-brand-600 text-brand-700 bg-brand-50/60'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Current Stock & Valuation</span>
        </button>

        <button
          onClick={() => { setActiveTab('valuation'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'valuation'
              ? 'border-brand-600 text-brand-700 bg-brand-50/60'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Category-wise Valuation (WAC)</span>
        </button>

        <button
          onClick={() => { setActiveTab('low-stock'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'low-stock'
              ? 'border-amber-500 text-amber-700 bg-amber-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Low Stock & Reorder Alerts</span>
        </button>

        <button
          onClick={() => { setActiveTab('profitability'); setPage(1); }}
          className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
            activeTab === 'profitability'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Product Gross Profitability (COGS)</span>
        </button>
      </div>

      {/* TAB 1: Current Stock */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search Product Name, SKU, Barcode..."
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-slate-400 font-medium">Category:</span>
              <input
                type="text"
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
                placeholder="All Categories"
                className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
            {isStockLoading ? (
              <div className="py-20 text-center text-slate-400 text-sm">Loading inventory stock...</div>
            ) : currentStockData?.data?.products?.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3.5">SKU / Code</th>
                        <th className="px-6 py-3.5">Product Description</th>
                        <th className="px-6 py-3.5">Category</th>
                        <th className="px-6 py-3.5 text-center">Status</th>
                        <th className="px-6 py-3.5 text-right">Available Stock</th>
                        <th className="px-6 py-3.5 text-right">Avg Cost (WAC)</th>
                        <th className="px-6 py-3.5 text-right">Selling Price</th>
                        <th className="px-6 py-3.5 text-right text-brand-700">Cost Value</th>
                        <th className="px-6 py-3.5 text-right">Retail Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                      {currentStockData.data.products.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/50">
                          <td className="px-6 py-3.5 font-bold text-slate-900">{p.sku}</td>
                          <td className="px-6 py-3.5 font-sans font-semibold text-slate-900">{p.productName}</td>
                          <td className="px-6 py-3.5 font-sans text-slate-500">{p.category}</td>
                          <td className="px-6 py-3.5 text-center font-sans">
                            {p.stockStatus === 'OUT_OF_STOCK' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Out of Stock
                              </span>
                            ) : p.stockStatus === 'LOW_STOCK' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Low Stock ({p.stockQuantity} / {p.minimumStockLevel})
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                In Stock
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-3.5 text-right font-bold text-slate-900">
                            {parseFloat(p.stockQuantity).toFixed(2)} {p.unit}
                          </td>
                          <td className="px-6 py-3.5 text-right">₹{parseFloat(p.averageCost).toFixed(2)}</td>
                          <td className="px-6 py-3.5 text-right">₹{parseFloat(p.sellingPrice).toFixed(2)}</td>
                          <td className="px-6 py-3.5 text-right font-bold text-brand-700">₹{parseFloat(p.inventoryValueAtCost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-3.5 text-right font-black text-slate-900">₹{parseFloat(p.inventoryValueAtSelling).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {currentStockData.data.totalPages > 1 && (
                  <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Page {currentStockData.data.page} of {currentStockData.data.totalPages}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setPage(p => Math.min(currentStockData.data.totalPages, p + 1))}
                        disabled={page === currentStockData.data.totalPages}
                        className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-slate-400 text-sm">No products found matching filters.</div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Valuation by Category */}
      {activeTab === 'valuation' && (
        <div className="space-y-6">
          {isValuationLoading ? (
            <div className="py-20 text-center text-slate-400 text-sm">Loading valuation analysis...</div>
          ) : valuationData?.data ? (
            <>
              {/* Summary KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Inventory Stock</span>
                  <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                    {valuationData.data.summary.totalUnits.toLocaleString()} Units
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Across {valuationData.data.summary.totalProducts} active catalog products</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-brand-600 uppercase tracking-wider block">Cost Basis Valuation</span>
                  <p className="text-2xl font-black text-brand-700 mt-1 font-mono">
                    ₹{valuationData.data.summary.totalCostValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Weighted Average Cost (WAC)</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">Retail Valuation</span>
                  <p className="text-2xl font-black text-emerald-700 mt-1 font-mono">
                    ₹{valuationData.data.summary.totalRetailValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Total catalog selling value</p>
                </div>

                <div className="bg-brand-900 text-white p-5 rounded-2xl shadow-md border-t-4 border-gold-500">
                  <span className="text-xs font-bold uppercase tracking-wider block text-gold-200">Potential Gross Margin</span>
                  <p className="text-3xl font-black mt-1 font-mono text-white">
                    {valuationData.data.summary.potentialMargin}%
                  </p>
                  <p className="text-[11px] text-brand-100/80 mt-1">
                    ₹{valuationData.data.summary.potentialProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })} potential profit
                  </p>
                </div>
              </div>

              {/* Category Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h3 className="font-bold text-slate-900 text-sm">Category-wise Valuation & Margin Analysis</h3>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3.5">Category</th>
                      <th className="px-6 py-3.5 text-center">Products</th>
                      <th className="px-6 py-3.5 text-right">Total Units</th>
                      <th className="px-6 py-3.5 text-right">Cost Valuation (WAC)</th>
                      <th className="px-6 py-3.5 text-right">Retail Valuation</th>
                      <th className="px-6 py-3.5 text-right">Potential Profit</th>
                      <th className="px-6 py-3.5 text-right text-emerald-700">Gross Margin (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                    {valuationData.data.categories.map((c) => (
                      <tr key={c.category} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-sans font-bold text-slate-900">{c.category}</td>
                        <td className="px-6 py-3.5 text-center">{c.productCount}</td>
                        <td className="px-6 py-3.5 text-right">{c.totalUnits.toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right">₹{c.costValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3.5 text-right">₹{c.retailValuation.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3.5 text-right">₹{c.potentialProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3.5 text-right font-black text-emerald-700">{c.potentialMargin}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 3: Low Stock Alerts */}
      {activeTab === 'low-stock' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Low Stock & Out-of-Stock Products</h3>
              <p className="text-slate-500 text-xs mt-0.5">Products whose stock is at or below the configured reorder threshold.</p>
            </div>
            <Link
              to="/purchases/new"
              className="px-3.5 py-1.5 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition-colors shadow-sm"
            >
              + Create Purchase Order
            </Link>
          </div>
          {isLowStockLoading ? (
            <div className="py-20 text-center text-slate-400 text-sm">Checking low stock alerts...</div>
          ) : lowStockData?.data?.products?.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-3.5">SKU</th>
                      <th className="px-6 py-3.5">Product Name</th>
                      <th className="px-6 py-3.5">Category</th>
                      <th className="px-6 py-3.5 text-center">Condition</th>
                      <th className="px-6 py-3.5 text-right">Current Stock</th>
                      <th className="px-6 py-3.5 text-right">Threshold Level</th>
                      <th className="px-6 py-3.5 text-right">Suggested Reorder</th>
                      <th className="px-6 py-3.5 text-right">Est. Reorder Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                    {lowStockData.data.products.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-bold text-slate-900">{p.sku}</td>
                        <td className="px-6 py-3.5 font-sans font-semibold text-slate-900">{p.productName}</td>
                        <td className="px-6 py-3.5 font-sans text-slate-500">{p.category}</td>
                        <td className="px-6 py-3.5 text-center font-sans">
                          {p.alertType === 'OUT_OF_STOCK' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Out of Stock
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Low Stock Warning
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right font-black text-rose-700">{parseFloat(p.stockQuantity).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right text-slate-500">{parseFloat(p.minimumStockLevel).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right font-bold text-brand-700">{parseFloat(p.reorderQuantity).toFixed(2)}</td>
                        <td className="px-6 py-3.5 text-right font-black text-slate-900">₹{parseFloat(p.estimatedReorderCost).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {lowStockData.data.totalPages > 1 && (
                <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Page {lowStockData.data.page} of {lowStockData.data.totalPages}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage(p => Math.min(lowStockData.data.totalPages, p + 1))}
                      disabled={page === lowStockData.data.totalPages}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-slate-400 text-sm">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              All inventory items are currently above their minimum threshold level.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Product Profitability */}
      {activeTab === 'profitability' && (
        <div className="space-y-4">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-slate-800">Sales Profitability Period:</span>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 font-medium"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                className="px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 font-medium"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Product-level COGS & Gross Profitability</h3>
              <p className="text-slate-500 text-xs mt-0.5">Calculated using historical unit cost snapshots captured at the exact moment of sale.</p>
            </div>
            {isProfitabilityLoading ? (
              <div className="py-20 text-center text-slate-400 text-sm">Analyzing sales and historical costs...</div>
            ) : profitabilityData?.data?.products?.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 font-bold border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3.5">SKU</th>
                        <th className="px-6 py-3.5">Product Name</th>
                        <th className="px-6 py-3.5">Category</th>
                        <th className="px-6 py-3.5 text-right">Units Sold</th>
                        <th className="px-6 py-3.5 text-right">Sales Revenue</th>
                        <th className="px-6 py-3.5 text-right">Total COGS</th>
                        <th className="px-6 py-3.5 text-right text-emerald-700">Gross Profit (₹)</th>
                        <th className="px-6 py-3.5 text-right">Gross Margin (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700 font-mono">
                      {profitabilityData.data.products.map((p) => (
                        <tr key={p.productId} className="hover:bg-slate-50/50">
                          <td className="px-6 py-3.5 font-bold text-slate-900">{p.sku}</td>
                          <td className="px-6 py-3.5 font-sans font-semibold text-slate-900">{p.productName}</td>
                          <td className="px-6 py-3.5 font-sans text-slate-500">{p.category}</td>
                          <td className="px-6 py-3.5 text-right font-bold">{p.totalQuantitySold.toFixed(2)} {p.unit}</td>
                          <td className="px-6 py-3.5 text-right">₹{p.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-3.5 text-right text-slate-500">₹{p.totalCogs.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-3.5 text-right font-black text-emerald-700">₹{p.grossProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-3.5 text-right font-bold">{p.grossMarginPercent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {profitabilityData.data.totalPages > 1 && (
                  <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Page {profitabilityData.data.page} of {profitabilityData.data.totalPages}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setPage(p => Math.min(profitabilityData.data.totalPages, p + 1))}
                        disabled={page === profitabilityData.data.totalPages}
                        className="px-3 py-1 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-slate-400 text-sm">No sales recorded in this date range.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryReports;
