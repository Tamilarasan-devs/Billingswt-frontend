import { useQuery } from '@tanstack/react-query';
import { 
  DollarSign, 
  FileText, 
  Package, 
  TrendingUp, 
  ArrowUpRight,
  Clock,
  ChevronRight,
  Users,
  ShoppingBag,
  AlertTriangle,
  ArrowDownRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../services/dashboardService';
import { BRAND_COLORS } from '../theme/brandTokens';

const StatCard = ({ title, value, icon: Icon, trend, colorClass, subtitle }) => (
  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm relative overflow-hidden group">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">{title}</p>
        <h3 className="text-2xl font-extrabold text-slate-900 mt-1 tracking-tight">{value}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl ${colorClass}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
    {trend && (
      <div className="flex items-center gap-1 mt-3 text-xs">
        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
        <span className="text-emerald-500 font-semibold">{trend}</span>
        <span className="text-slate-400 ml-1">vs last month</span>
      </div>
    )}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-xl shadow-xl border border-brand-200 text-xs">
        <p className="text-slate-500 font-medium mb-1">{label}</p>
        <p className="text-brand-600 font-bold text-base font-mono">
          ₹{parseFloat(payload[0].value).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </p>
      </div>
    );
  }
  return null;
};

const Dashboard = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: getDashboardStats,
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse pb-8">
        <div>
          <div className="h-7 bg-slate-200 rounded-lg w-64 mb-2"></div>
          <div className="h-4 bg-slate-200 rounded w-80"></div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white p-5 rounded-2xl h-28 border border-slate-200"></div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="text-center p-8 bg-red-50 text-red-600 rounded-2xl">
        <h3 className="text-lg font-bold">Failed to load dashboard</h3>
        <p className="text-sm mt-1">Please check your connection and try again.</p>
      </div>
    );
  }

  const {
    stats, chartData, recentBills, topProducts, recentPurchases,
    topCustomersByOutstanding, topSuppliersByOutstanding,
    recentCustomerPayments, recentSupplierPayments
  } = data?.data || {};

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-slate-500 text-sm mt-0.5">Here is a real-time summary of your sales and inventory operations.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/billing"
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            Open POS Billing
          </Link>
          <Link
            to="/reports/daily"
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Daily Report
          </Link>
        </div>
      </div>

      {/* Main KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Today's Sales" 
          value={`₹${parseFloat(stats?.todaySales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          icon={TrendingUp}
          colorClass="bg-brand-50 text-brand-600 border border-brand-100"
          subtitle="Collected today"
        />
        <StatCard 
          title="Total Revenue" 
          value={`₹${parseFloat(stats?.totalRevenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          colorClass="bg-gold-50 text-gold-700 border border-gold-200"
          subtitle="All-time sales"
        />
        <StatCard 
          title="Total Invoices" 
          value={stats?.totalBills || 0}
          icon={FileText}
          colorClass="bg-brand-50 text-brand-700 border border-brand-100"
          subtitle="Bills generated"
        />
        <StatCard 
          title="Registered Customers" 
          value={stats?.totalCustomers || 0}
          icon={Users}
          colorClass="bg-brand-100/60 text-brand-700 border border-brand-200"
          subtitle="Customer database"
        />
      </div>

      {/* Secondary Stock & Purchase Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Catalog & Valuation</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{stats?.totalProducts || 0} Products</div>
            <div className="text-xs text-brand-600 font-semibold mt-0.5">
              ₹{parseFloat(stats?.totalInventoryValuation || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} Cost Basis
            </div>
          </div>
          <Link to="/reports/inventory" className="text-xs font-bold text-brand-600 hover:underline">
            Valuation →
          </Link>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Low Stock Attention</div>
            <div className="text-xl font-bold text-amber-600 mt-1 flex items-center gap-2">
              {stats?.lowStockCount || 0} Items
              {stats?.outOfStockCount > 0 && (
                <span className="text-[10px] bg-rose-50 text-rose-600 px-1.5 py-0.5 rounded font-bold border border-rose-200">
                  {stats?.outOfStockCount} OOS
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{stats?.totalInventoryUnits || 0} Total Units</div>
          </div>
          <Link to="/reports/inventory" className="text-xs font-bold text-amber-600 hover:underline">
            Reorder List →
          </Link>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Today's Purchases</div>
            <div className="text-xl font-bold text-brand-700 mt-1">
              ₹{parseFloat(stats?.todayPurchases || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Inward Stock</div>
          </div>
          <Link to="/purchases" className="text-xs font-bold text-brand-600 hover:underline">
            Inward Stock →
          </Link>
        </div>
      </div>

      {/* Outstanding Dues & Cash Flow Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Customer Receivables Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Customer Khata Receivables</h3>
              <p className="text-xs text-slate-500">
                {stats?.customersWithOutstandingCount || 0} customer(s) with due
                {stats?.totalCustomerOverdue > 0 && (
                  <span className="ml-2 text-rose-600 font-bold">
                    (₹{parseFloat(stats.totalCustomerOverdue).toLocaleString('en-IN')} Overdue)
                  </span>
                )}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-brand-600 font-mono">
                ₹{parseFloat(stats?.totalCustomerOutstanding || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <Link to="/outstanding/customers" className="text-xs font-bold text-brand-600 hover:underline">
                View Receivables →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-bold text-slate-500 uppercase text-[10px] mb-2">Top Due Customers</div>
              {topCustomersByOutstanding && topCustomersByOutstanding.length > 0 ? (
                <div className="space-y-2">
                  {topCustomersByOutstanding.map(c => (
                    <Link key={c.id} to={`/customers/${c.id}`} className="flex justify-between items-center p-2 rounded-xl bg-slate-50 hover:bg-brand-50 transition-colors">
                      <span className="font-semibold text-slate-900 truncate pr-2">{c.customerName}</span>
                      <span className="font-mono font-bold text-rose-600">₹{Number(c.outstandingBalance).toFixed(2)}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 py-3">No customer dues pending.</div>
              )}
            </div>
            <div>
              <div className="font-bold text-slate-500 uppercase text-[10px] mb-2">Recent Customer Receipts</div>
              {recentCustomerPayments && recentCustomerPayments.length > 0 ? (
                <div className="space-y-2">
                  {recentCustomerPayments.map(p => (
                    <div key={p.id} className="flex justify-between items-center p-2 rounded-xl bg-emerald-50/40">
                      <span className="font-medium text-slate-700 truncate pr-2">{p.customer?.customerName || p.paymentNumber}</span>
                      <span className="font-mono font-bold text-emerald-700">+₹{parseFloat(p.amount).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 py-3">No recent customer payments.</div>
              )}
            </div>
          </div>
        </div>

        {/* Supplier Payables Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Supplier Payables</h3>
              <p className="text-xs text-slate-500">
                {stats?.suppliersWithOutstandingCount || 0} supplier(s) awaiting settlement
              </p>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-rose-600 font-mono">
                ₹{parseFloat(stats?.totalSupplierOutstanding || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <Link to="/outstanding/suppliers" className="text-xs font-bold text-brand-600 hover:underline">
                View Payables →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-bold text-slate-500 uppercase text-[10px] mb-2">Top Suppliers Payable</div>
              {topSuppliersByOutstanding && topSuppliersByOutstanding.length > 0 ? (
                <div className="space-y-2">
                  {topSuppliersByOutstanding.map(s => (
                    <Link key={s.id} to={`/suppliers/${s.id}`} className="flex justify-between items-center p-2 rounded-xl bg-slate-50 hover:bg-brand-50 transition-colors">
                      <span className="font-semibold text-slate-900 truncate pr-2">{s.supplierName}</span>
                      <span className="font-mono font-bold text-rose-600">₹{Number(s.outstandingBalance).toFixed(2)}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 py-3">No supplier payables pending.</div>
              )}
            </div>
            <div>
              <div className="font-bold text-slate-500 uppercase text-[10px] mb-2">Recent Supplier Payouts</div>
              {recentSupplierPayments && recentSupplierPayments.length > 0 ? (
                <div className="space-y-2">
                  {recentSupplierPayments.map(p => (
                    <div key={p.id} className="flex justify-between items-center p-2 rounded-xl bg-gold-50/70 border border-gold-100">
                      <span className="font-medium text-slate-800 truncate pr-2">{p.supplier?.supplierName || p.paymentNumber}</span>
                      <span className="font-mono font-bold text-gold-700">₹{parseFloat(p.amount).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 py-3">No recent supplier payments.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Chart & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart Area */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">Revenue Analytics</h3>
              <p className="text-slate-500 text-xs">Last 7 days daily sales aggregate</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-[10px] font-bold uppercase tracking-wider">
              Live Trend
            </span>
          </div>
          <div className="h-[300px] w-full bg-brand-50/30 rounded-xl p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={BRAND_COLORS.chart.primary} stopOpacity={0.28}/>
                    <stop offset="95%" stopColor={BRAND_COLORS.chart.primary} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={BRAND_COLORS.chart.grid} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: BRAND_COLORS.chart.axis, fontSize: 11 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: BRAND_COLORS.chart.axis, fontSize: 11 }}
                  tickFormatter={(value) => `₹${value}`}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: BRAND_COLORS.purple[200], strokeWidth: 1, strokeDasharray: '4 4' }} />
                <Area 
                  type="monotone" 
                  dataKey="sales" 
                  stroke={BRAND_COLORS.chart.primary} 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: BRAND_COLORS.chart.secondary }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Recent Bills</h3>
            <Link to="/sales" className="text-brand-600 hover:text-brand-700 text-xs font-bold flex items-center">
              View All <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </Link>
          </div>
          <div className="flex-1 p-4 overflow-y-auto max-h-[300px]">
            {recentBills && recentBills.length > 0 ? (
              <div className="space-y-3.5">
                {recentBills.map(bill => (
                  <div key={bill.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-brand-50/50 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{bill.customerName}</p>
                      <div className="flex items-center text-[11px] text-slate-400 mt-0.5">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(bill.invoiceDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-900 font-mono">
                        ₹{parseFloat(bill.grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                      <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                        {bill.paymentMode || 'Paid'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-8">
                <FileText className="w-8 h-8 mb-2 text-slate-300" />
                <p>No transactions yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
