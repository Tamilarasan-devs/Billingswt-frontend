import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Package, FileText, History, LogOut, 
  Barcode as BarcodeIcon, Store, Shield, Users, ShoppingBag, 
  Layers, BarChart3, ShieldCheck, Boxes, Building2, Wallet 
} from 'lucide-react';
import { useAuth } from '../store/AuthContext';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Billing POS', path: '/billing', icon: FileText },
  { name: 'Customers (Khata)', path: '/customers', icon: Users },
  { name: 'Suppliers', path: '/suppliers', icon: Building2 },
  { name: 'Receivables Due', path: '/outstanding/customers', icon: Wallet },
  { name: 'Payables Due', path: '/outstanding/suppliers', icon: Building2 },
  { name: 'Products', path: '/products', icon: Package },
  { name: 'Stock & Inventory', path: '/stock', icon: Layers },
  { name: 'Purchases', path: '/purchases', icon: ShoppingBag },
  { name: 'Daily Report', path: '/reports/daily', icon: BarChart3 },
  { name: 'GST Reports', path: '/reports/gst', icon: ShieldCheck },
  { name: 'Inventory Reports', path: '/reports/inventory', icon: Boxes },
  { name: 'Sales History', path: '/sales', icon: History },
  { name: 'Barcode Studio', path: '/barcodes', icon: BarcodeIcon },
  { name: 'Business Profile', path: '/profile', icon: Store },
];

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, logoutUser } = useAuth();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-slate-900 via-brand-900 to-slate-900 border-r border-brand-700/40 text-white shadow-xl flex flex-col h-screen transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-600/30 rounded-xl border border-gold-500/40 text-gold-200 relative shadow-inner">
              <Package className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-gold-500 ring-2 ring-brand-900"></span>
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-tight block leading-tight">Fruition Innovix</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-200 mt-0.5 block">Billing Suite</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 ${
                    isActive
                      ? 'bg-brand-600 text-white font-semibold border border-gold-500/50 shadow-md shadow-brand-600/25'
                      : 'text-brand-100/75 font-medium hover:bg-white/10 hover:text-white border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-gold-200 stroke-[2.2]' : 'text-brand-200/70 group-hover:text-gold-200'}`} />
                    <span className="flex-1">{item.name}</span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-gold-500"></span>}
                  </>
                )}
              </NavLink>
            );
          })}

          {user?.role === 'SUPER_ADMIN' && (
            <>
              <div className="pt-4 pb-1 px-3 text-[10px] font-extrabold tracking-wider text-gold-200 uppercase">
                Admin Control
              </div>
              <NavLink
                to="/admin/licenses"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all duration-150 border ${
                    isActive
                      ? 'bg-brand-600 text-white border-gold-500/60 shadow-md shadow-brand-600/25'
                      : 'text-brand-100/85 bg-white/5 border-white/10 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Shield className="w-5 h-5 text-gold-500" />
                License Manager
              </NavLink>
              <NavLink
                to="/admin/users"
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all duration-150 border ${
                    isActive
                      ? 'bg-brand-600 text-white border-gold-500/60 shadow-md shadow-brand-600/25'
                      : 'text-brand-100/85 bg-white/5 border-white/10 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Users className="w-5 h-5 text-gold-500" />
                Registered Clients
              </NavLink>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
        <button
          onClick={logoutUser}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-all duration-200"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </div>
    </>
  );
};

export default Sidebar;
