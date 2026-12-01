import { Outlet } from 'react-router-dom';
import { Package } from 'lucide-react';

const AuthLayout = () => {
  return (
    <div className="min-h-screen flex bg-white font-sans text-slate-900">
      {/* Left Panel - Branding & Visual (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between overflow-hidden bg-brand-900 p-12">
        {/* Dynamic Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-900 via-brand-700/60 to-brand-900"></div>
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] bg-brand-500/25 rounded-full blur-[110px]"></div>
        <div className="absolute bottom-0 right-0 w-[420px] h-[420px] bg-gold-500/15 rounded-full blur-[120px]"></div>
        
        {/* Content Overlay */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-3">
            <div className="p-2.5 bg-white/10 backdrop-blur-md border border-gold-500/40 rounded-xl">
              <Package className="w-7 h-7 text-gold-200" />
            </div>
            <div>
              <span className="text-2xl font-extrabold text-white tracking-tight block">Fruition Innovix</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-200">Enterprise SaaS</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md animate-fade-in" style={{ animationDelay: '200ms' }}>
          <span className="inline-block px-3 py-1 rounded-full bg-gold-500/20 border border-gold-500/40 text-gold-200 text-[11px] font-bold uppercase tracking-wider mb-5">
            Premium Billing & Khata Suite
          </span>
          <h2 className="text-4xl font-bold text-white mb-6 leading-tight">
            Streamline your enterprise billing & management.
          </h2>
          <p className="text-lg text-brand-100/90 font-medium">
            Experience seamless GST invoicing, customer Khata ledgers, supplier settlements, and fast POS integration.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 text-sm text-brand-200/80 font-medium">
          <span>&copy; {new Date().getFullYear()} Fruition Innovix</span>
          <span className="w-1 h-1 rounded-full bg-gold-500"></span>
          <span>Enterprise SaaS</span>
        </div>
      </div>

      {/* Right Panel - Form Container */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-12 relative bg-slate-50 lg:bg-white overflow-hidden">
        
        {/* Mobile Background Decorations */}
        <div className="absolute top-0 -left-4 w-72 h-72 bg-brand-200 rounded-full filter blur-3xl opacity-30 lg:hidden"></div>
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-gold-200 rounded-full filter blur-3xl opacity-30 lg:hidden"></div>

        {/* Mobile Logo (Visible only on smaller screens) */}
        <div className="lg:hidden flex flex-col items-center gap-3 mb-8 relative z-10 animate-fade-in">
          <div className="p-3 bg-white shadow-sm border border-brand-200 rounded-2xl">
            <Package className="w-8 h-8 text-brand-600" />
          </div>
          <span className="text-2xl font-extrabold text-slate-900 tracking-tight">Fruition Innovix</span>
        </div>

        <div className="w-full max-w-[420px] relative z-10 animate-fade-in lg:p-0 p-8 lg:bg-transparent lg:shadow-none bg-white shadow-xl border border-slate-200 rounded-3xl" style={{ animationDelay: '100ms' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
