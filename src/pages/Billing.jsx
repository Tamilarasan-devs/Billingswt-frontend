import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Search, Plus, Minus, Trash2, ShoppingCart, Loader2, Package, CheckCircle2, 
  ChevronDown, Barcode as BarcodeIcon, User, Phone, Calendar, Hash, Printer, 
  Save, CreditCard, Wallet, Smartphone, Building, MoreHorizontal, History, 
  X, RotateCcw, FileText, Check, UserPlus, Users, ShieldCheck, MapPin, Eye, BookOpen
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getProducts, getProductByBarcode } from '../services/productService';
import { createInvoice } from '../services/billingService';
import { searchCustomers, createCustomer } from '../services/customerService';
import { getBusinessProfile } from '../services/businessService';
import ThermalReceipt from '../components/ThermalReceipt';
import InvoiceModal from '../components/InvoiceModal';
import { saveOfflineInvoice } from '../utils/offlineSync';
import { INDIAN_STATES } from './BusinessProfile';


const PAYMENT_MODES = [
  { id: 'Cash', label: 'Cash', icon: Wallet },
  { id: 'Card', label: 'Card', icon: CreditCard },
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'Net Banking', label: 'Net Banking', icon: Building },
  { id: 'Credit', label: 'Credit', icon: BookOpen },
  { id: 'Others', label: 'Others', icon: MoreHorizontal },
];

const Billing = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);
  const customerContainerRef = useRef(null);

  // Form & Cart State
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedCustomerObj, setSelectedCustomerObj] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState(null);
  const [dueDate, setDueDate] = useState('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [debouncedCustomerQuery, setDebouncedCustomerQuery] = useState('');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickCustomer, setQuickCustomer] = useState({ customerName: '', mobileNumber: '', address: '' });

  // GST & Compliance State
  const { data: profileData } = useQuery({
    queryKey: ['business-profile'],
    queryFn: getBusinessProfile,
  });
  const businessProfile = profileData?.data || {};

  const [isGstInvoice, setIsGstInvoice] = useState(false);
  const [placeOfSupply, setPlaceOfSupply] = useState('Karnataka');
  const [buyerGstin, setBuyerGstin] = useState('');
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  useEffect(() => {
    if (businessProfile) {
      if (businessProfile.isGstEnabled && businessProfile.gstRegistrationType === 'REGULAR') {
        setIsGstInvoice(true);
      }
      if (businessProfile.state) {
        setPlaceOfSupply(businessProfile.state);
      }
    }
  }, [businessProfile.isGstEnabled, businessProfile.gstRegistrationType, businessProfile.state]);

  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [discount, setDiscount] = useState(0);
  const [cart, setCart] = useState([]);

  // Search State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Success / Print State
  const [isSuccess, setIsSuccess] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState(null);
  const [shouldPrint, setShouldPrint] = useState(false);

  // Current Date Display
  const [currentDate, setCurrentDate] = useState(new Date().toLocaleString('en-IN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  }));

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date().toLocaleString('en-IN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
      }));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (customerContainerRef.current && !customerContainerRef.current.contains(event.target)) {
        setIsCustomerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounce customer search input (triggers on either name or phone typing)
  useEffect(() => {
    const activeQuery = customerMobile || customerName || '';
    const handler = setTimeout(() => {
      setDebouncedCustomerQuery(activeQuery);
    }, 250);
    return () => clearTimeout(handler);
  }, [customerMobile, customerName]);

  // Query customers for POS autocomplete
  const { data: customerData } = useQuery({
    queryKey: ['posCustomerSearch', debouncedCustomerQuery],
    queryFn: () => searchCustomers(debouncedCustomerQuery),
    enabled: isCustomerDropdownOpen && debouncedCustomerQuery.trim().length >= 1
  });
  const matchingCustomers = customerData?.data?.customers || [];

  // Quick Add Customer Mutation
  const quickCustomerMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: (res) => {
      const created = res.data.customer;
      setSelectedCustomerId(created.id);
      setSelectedCustomerObj(created);
      setCustomerName(created.customerName);
      setCustomerMobile(created.mobileNumber);
      setIsQuickAddOpen(false);
      setIsCustomerDropdownOpen(false);
      toast.success(`Customer ${created.customerName} saved and attached`);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to create customer');
    }
  });

  const handleSelectCustomer = (cust) => {
    setSelectedCustomerId(cust.id);
    setSelectedCustomerObj(cust);
    setCustomerName(cust.customerName);
    setCustomerMobile(cust.mobileNumber);
    setIsCustomerDropdownOpen(false);
    toast.success(`Selected customer: ${cust.customerName}`);
  };

  const handleSelectWalkIn = () => {
    setSelectedCustomerId(null);
    setSelectedCustomerObj(null);
    setPaidAmountInput(null);
    setDueDate('');
    setCustomerName('Walk-in Customer');
    setCustomerMobile('9999999999');
    setIsCustomerDropdownOpen(false);
  };

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Query Products for Search
  const { data: productsData, isLoading: isSearching } = useQuery({
    queryKey: ['productsSearch', debouncedSearch],
    queryFn: () => getProducts(1, 50, debouncedSearch),
  });

  const searchResults = productsData?.data?.products || [];

  const createMutation = useMutation({
    mutationFn: createInvoice,
    onSuccess: (res) => {
      queryClient.invalidateQueries(['productsSearch']);
      queryClient.invalidateQueries(['dashboardStats']);
      queryClient.invalidateQueries(['invoices']);
      const inv = res.data.invoice;
      setCreatedInvoice(inv);
      setIsSuccess(true);
      toast.success('Invoice saved successfully!');
      if (shouldPrint) {
        toast.success('Sending 4-inch bill to printer...');
        setTimeout(() => {
          window.print();
        }, 600);
      }
    },
    onError: (err, variables) => {
      const isNetworkError = !err.response || err.message === 'Network Error';
      if (isNetworkError) {
        const mockInvoice = saveOfflineInvoice(variables);
        setCreatedInvoice(mockInvoice);
        setIsSuccess(true);
        setCart([]);
        setDiscount(0);
        setNotes('');
        setCustomerName('');
        setCustomerMobile('');
        toast.success('Connection lost: Bill saved locally and will auto-sync.');
        if (shouldPrint) {
          toast.success('Sending 4-inch bill to printer...');
          setTimeout(() => {
            window.print();
          }, 600);
        }
      } else {
        toast.error(err.response?.data?.message || 'Failed to generate invoice');
      }
    }
  });

  const handleAddToCart = (product) => {
    if (Number(product.stockQuantity) <= 0 && product.itemType !== 'Service') {
      toast.error(`"${product.productName}" is out of stock`);
      return;
    }

    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.product.id === product.id);
      if (existingItem) {
        if (existingItem.quantity >= Number(product.stockQuantity) && product.itemType !== 'Service') {
          toast.error('Cannot add more than available stock in inventory');
          return prevCart;
        }
        return prevCart.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: Number((item.quantity + 1).toFixed(2)) }
            : item
        );
      }
      return [...prevCart, { product, quantity: 1 }];
    });
    setSearch('');
    setIsDropdownOpen(false);
    toast.success(`Added ${product.productName} to bill`, { duration: 1500, position: 'bottom-right' });
  };

  const updateQuantity = (productId, newQty) => {
    const qtyNum = Number(newQty);
    if (isNaN(qtyNum) || qtyNum <= 0) return;

    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.product.id === productId) {
          if (qtyNum > Number(item.product.stockQuantity) && item.product.itemType !== 'Service') {
            toast.error(`Exceeded maximum available stock (${item.product.stockQuantity})`);
            return item;
          }
          return { ...item, quantity: qtyNum };
        }
        return item;
      });
    });
  };

  const incrementQty = (productId, delta) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.product.id === productId) {
          const newQty = Number((item.quantity + delta).toFixed(2));
          if (newQty <= 0) return item;
          if (newQty > Number(item.product.stockQuantity) && item.product.itemType !== 'Service') {
            toast.error(`Exceeded maximum available stock (${item.product.stockQuantity})`);
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      });
    });
  };

  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.product.id !== productId));
  };

  const handleClearCart = () => {
    if (cart.length === 0) return;
    if (window.confirm('Are you sure you want to clear the current bill?')) {
      setCart([]);
      setDiscount(0);
      setNotes('');
      toast.success('Bill cleared');
    }
  };

  const handleSaveInvoice = (printAfterSave = false) => {
    if (!customerName.trim()) {
      toast.error('Customer Name is required to generate the bill');
      return;
    }
    if (!customerMobile.trim()) {
      toast.error('Customer Phone Number is required to generate the bill');
      return;
    }
    if (cart.length === 0) {
      toast.error('Please add at least one item to the cart before saving');
      return;
    }

    const effectivePaid = paidAmountInput !== null
      ? Number(paidAmountInput)
      : (paymentMode === 'Credit' ? 0 : totalAmount);

    if (effectivePaid < 0 || effectivePaid > totalAmount) {
      toast.error('Amount paid must be between ₹0 and Total Amount');
      return;
    }

    const isCreditOrPartialDue = effectivePaid < totalAmount || paymentMode === 'Credit';
    if (isCreditOrPartialDue && !selectedCustomerId) {
      toast.error('Credit or partial-due sale requires selecting or adding a registered Customer first');
      return;
    }

    setShouldPrint(printAfterSave);

    const payload = {
      customerId: selectedCustomerId || null,
      customerName: customerName.trim(),
      customerMobile: customerMobile.trim(),
      paymentMode,
      paidAmount: Number(effectivePaid.toFixed(2)),
      dueDate: dueDate || null,
      idempotencyKey: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      discount: Number(discount || 0),
      notes: notes.trim(),
      isGstInvoice,
      placeOfSupply,
      buyerGstin: buyerGstin.trim() || null,
      items: cart.map(item => ({
        productId: item.product.id,
        quantity: Number(item.quantity),
        unitPrice: parseFloat(item.product.sellingPrice),
        hsnCode: item.product.hsnCode || null,
        gstRate: parseFloat(item.product.gstRate || 0),
        taxInclusive: item.product.taxInclusive !== undefined ? Boolean(item.product.taxInclusive) : true
      }))
    };

    if (!navigator.onLine) {
      const mockInvoice = saveOfflineInvoice(payload);
      setCreatedInvoice(mockInvoice);
      setIsSuccess(true);
      setCart([]);
      setDiscount(0);
      setNotes('');
      setCustomerName('');
      setCustomerMobile('');
      setSelectedCustomerId(null);
      setSelectedCustomerObj(null);
      setPaidAmountInput(null);
      setDueDate('');
      toast.success('Offline mode: Bill saved locally and will auto-sync when online.');
      if (printAfterSave) {
        toast.success('Sending bill to printer...');
        setTimeout(() => {
          window.print();
        }, 600);
      }
      return;
    }

    createMutation.mutate(payload);
  };

  // Keyboard Shortcuts via useEffect
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);

      if (e.key === 'F9') {
        e.preventDefault();
        handleSaveInvoice(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleSaveInvoice(false);
      } else if (e.key === 'F7') {
        e.preventDefault();
        navigate('/sales');
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsDropdownOpen(true);
      } else if (e.key === 'Escape') {
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else if (isCustomerDropdownOpen) {
          setIsCustomerDropdownOpen(false);
        } else if (!isInput && cart.length > 0) {
          handleClearCart();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart, customerName, customerMobile, selectedCustomerId, paymentMode, discount, notes, isGstInvoice, placeOfSupply, buyerGstin, isDropdownOpen, isCustomerDropdownOpen]);

  // Calculations & Live GST Breakdown
  const sellerState = businessProfile.state || 'Karnataka';
  const isInterState = isGstInvoice && (sellerState.toLowerCase() !== placeOfSupply.toLowerCase());

  let cartGross = 0;
  let cartTaxable = 0;
  let cartCgst = 0;
  let cartSgst = 0;
  let cartIgst = 0;
  let cartTotalTax = 0;
  let cartGrandTotal = 0;

  const totalItemsCount = cart.length;
  const totalQtyCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const lineGrossTotals = cart.map(item => {
    const rate = parseFloat(item.product.sellingPrice) || 0;
    const gross = Number((rate * item.quantity).toFixed(2));
    cartGross += gross;
    return gross;
  });

  const discountVal = Number(discount || 0);

  cart.forEach((item, idx) => {
    const gross = lineGrossTotals[idx];
    const proratedDisc = cartGross > 0 ? Number((discountVal * (gross / cartGross)).toFixed(2)) : 0;
    const netGross = Math.max(0, Number((gross - proratedDisc).toFixed(2)));

    const itemGstRate = isGstInvoice ? parseFloat(item.product.gstRate || 0) : 0;
    const isTaxInclusive = item.product.taxInclusive !== undefined ? Boolean(item.product.taxInclusive) : true;

    let lineTaxable = netGross;
    let lineTax = 0;
    let lineTotal = netGross;

    if (itemGstRate > 0) {
      if (isTaxInclusive) {
        lineTaxable = Number((netGross / (1 + (itemGstRate / 100))).toFixed(2));
        lineTax = Number((netGross - lineTaxable).toFixed(2));
        lineTotal = netGross;
      } else {
        lineTaxable = netGross;
        lineTax = Number((lineTaxable * (itemGstRate / 100)).toFixed(2));
        lineTotal = Number((lineTaxable + lineTax).toFixed(2));
      }
    }

    let lineCgst = 0;
    let lineSgst = 0;
    let lineIgst = 0;

    if (itemGstRate > 0) {
      if (isInterState) {
        lineIgst = lineTax;
      } else {
        lineCgst = Number((lineTax / 2).toFixed(2));
        lineSgst = Number((lineTax - lineCgst).toFixed(2));
      }
    }

    cartTaxable += lineTaxable;
    cartCgst += lineCgst;
    cartSgst += lineSgst;
    cartIgst += lineIgst;
    cartTotalTax += lineTax;
    cartGrandTotal += lineTotal;
  });

  const subTotal = cartGross;
  const totalAmount = isGstInvoice ? Number(cartGrandTotal.toFixed(2)) : Math.max(0, cartGross - discountVal);

  if (isSuccess && createdInvoice) {
    return (
      <div className="max-w-6xl mx-auto my-6 animate-fade-in px-4">
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
              background: #fff !important;
            }
            #thermal-receipt, #thermal-receipt * {
              visibility: visible !important;
              color: #000 !important;
            }
            #thermal-receipt {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 4in !important;
              max-width: 4in !important;
              margin: 0 !important;
              padding: 4mm !important;
              background: white !important;
              font-size: 11pt !important;
              font-family: 'Courier New', Courier, monospace !important;
              box-shadow: none !important;
              border: none !important;
            }
            @page {
              size: 4in auto;
              margin: 0mm;
            }
          }
        `}</style>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Success Status & Action Controls */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xl text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-inner">
              <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Bill Saved Successfully!</h2>
            <p className="text-slate-500 text-sm mt-1 mb-6">
              Invoice No: <span className="font-mono font-bold text-slate-900 bg-slate-100 px-3 py-1 rounded-md ml-1">{createdInvoice.invoiceNumber}</span>
            </p>

            <div className="bg-brand-50/70 p-4 rounded-2xl border border-brand-200/80 mb-6 w-full text-left text-xs text-brand-900 font-medium leading-relaxed">
              <strong>🖨️ 4-Inch Thermal POS Bill Ready:</strong> The printer layout on the right is calibrated specifically for a standard 4-inch (100mm) thermal receipt roll. Its length adjusts dynamically according to the number of products listed.
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full justify-center mb-3">
              <button
                type="button"
                onClick={() => setIsInvoiceModalOpen(true)}
                className="flex-1 py-3.5 bg-brand-600 text-white rounded-xl font-bold hover:bg-brand-700 transition-all flex items-center justify-center gap-2 shadow-md shadow-brand-600/20 text-sm"
              >
                <FileText className="w-4 h-4 stroke-[2.5]" />
                <span>A4 Tax Invoice & Options</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-3.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-md text-sm"
              >
                <Printer className="w-4 h-4 stroke-[2.5]" />
                <span>Print 4-Inch Bill</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsSuccess(false);
                setCreatedInvoice(null);
                setCart([]);
                setDiscount(0);
                setNotes('');
                setCustomerName('');
                setCustomerMobile('');
                setSearch('');
              }}
              className="w-full py-3.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 text-sm mb-3"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>New Bill (F8/F9)</span>
            </button>
            <Link
              to="/sales"
              className="w-full py-3 border border-slate-200 bg-slate-50 text-slate-700 rounded-xl font-bold hover:bg-slate-100/80 transition-colors text-xs block text-center"
            >
              View Recent Bills & Sales History
            </Link>
          </div>

          {/* Right: 4-Inch Thermal POS Bill Preview */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Printer className="w-4 h-4 text-brand-600" />
              <span>4-Inch Thermal Receipt (Live Printer Preview)</span>
            </div>

            <ThermalReceipt invoice={createdInvoice} items={cart} dateString={currentDate} />
          </div>
        </div>

        {/* Modal for A4 Tax Invoice and Switchable Print */}
        <InvoiceModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          invoice={createdInvoice}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100vh-6rem)] pb-12 animate-fade-in space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-md shadow-brand-600/20">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">New Bill</h1>
            <p className="text-xs text-slate-500 font-medium">Textile Point of Sale (POS) Terminal</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/sales"
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-all shadow-sm flex items-center gap-1.5"
            title="Shortcut: F7"
          >
            <History className="w-4 h-4 text-slate-500" />
            <span>Recent Bills</span>
            <kbd className="ml-1 px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] text-slate-500 font-mono">F7</kbd>
          </Link>
          <button
            type="button"
            onClick={handleClearCart}
            disabled={cart.length === 0}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-700 font-semibold text-xs hover:bg-rose-100/60 transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Clear Cart</span>
          </button>
        </div>
      </div>

      {/* Customer & Bill Details Card (White Top Banner with Autocomplete) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm relative" ref={customerContainerRef}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          
          {/* Customer Name with Autocomplete */}
          <div className="flex flex-col pr-2 relative">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <User className="w-3 h-3 text-brand-600" /> Customer Name <span className="text-rose-500">*</span>
              </span>
              {selectedCustomerId ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded border border-brand-200">
                  Linked Customer
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerId(null)}
                    className="hover:text-rose-600"
                    title="Unlink Customer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleSelectWalkIn}
                  className="text-[10px] text-brand-600 hover:text-brand-700 font-bold hover:underline"
                >
                  Walk-in
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={customerName}
              onFocus={() => setIsCustomerDropdownOpen(true)}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setIsCustomerDropdownOpen(true);
              }}
              placeholder="Search or enter name *"
              className="font-bold text-slate-900 text-sm bg-transparent border-0 border-b border-slate-300 focus:border-brand-600 focus:ring-0 px-0 py-1 transition-colors placeholder-slate-400 font-medium"
            />
          </div>

          {/* Mobile Number with Autocomplete */}
          <div className="flex flex-col sm:pl-4 sm:pr-2 pt-3 sm:pt-0 relative">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-600" /> Phone Number <span className="text-rose-500">*</span>
              </span>
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(true)}
                className="text-[10px] text-emerald-600 hover:text-emerald-800 font-bold hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-2.5 h-2.5" /> New
              </button>
            </div>
            <input
              type="text"
              required
              value={customerMobile}
              onFocus={() => setIsCustomerDropdownOpen(true)}
              onChange={(e) => {
                setCustomerMobile(e.target.value);
                setIsCustomerDropdownOpen(true);
              }}
              placeholder="Enter phone number *"
              className="font-mono text-slate-900 text-sm bg-transparent border-0 border-b border-slate-300 focus:border-emerald-600 focus:ring-0 px-0 py-1 transition-colors placeholder-slate-400"
            />
          </div>

          {/* Bill Date & Time */}
          <div className="flex flex-col sm:pl-4 sm:pr-2 pt-3 sm:pt-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-600" /> Bill Date & Time
            </span>
            <span className="font-semibold text-slate-800 text-sm py-1 font-mono">
              {currentDate}
            </span>
          </div>

          {/* Bill No indicator */}
          <div className="flex flex-col sm:pl-4 pt-3 sm:pt-0">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Hash className="w-3 h-3 text-brand-600" /> Bill No.
            </span>
            <div className="flex items-center gap-1.5 py-0.5">
              <span className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs border ${
                isGstInvoice ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-brand-50 text-brand-700 border-brand-200'
              }`}>
                {isGstInvoice ? (businessProfile.gstInvoicePrefix || 'GST') : 'TXB'}-AUTO
              </span>
              <span className="text-[11px] text-slate-400 font-medium">Assigned on save</span>
            </div>
          </div>

        </div>

        {/* GST & Statutory Controls Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isGstInvoice}
                onChange={(e) => setIsGstInvoice(e.target.checked)}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
              />
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
                GST Tax Invoice
              </span>
            </label>

            {isGstInvoice && (
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                isInterState 
                  ? 'bg-amber-50 text-amber-700 border-amber-200' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {isInterState ? 'Inter-state (IGST Applicable)' : 'Intra-state (CGST + SGST Split)'}
              </span>
            )}
          </div>

          {isGstInvoice && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-500 font-medium">Place of Supply:</span>
                <select
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-600"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Buyer GSTIN:</span>
                <input
                  type="text"
                  maxLength={15}
                  value={buyerGstin}
                  onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                  placeholder="Optional B2B GSTIN"
                  className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-mono font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-brand-600 uppercase w-36"
                />
              </div>
            </div>
          )}
        </div>

        {/* Customer Autocomplete Dropdown Menu */}
        {isCustomerDropdownOpen && (
          <div className="absolute left-4 right-4 top-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 p-2 max-h-72 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
              <span>Customer Autocomplete</span>
              <button
                type="button"
                onClick={() => setIsCustomerDropdownOpen(false)}
                className="hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-1 space-y-1">
              {/* Quick Options */}
              <div className="grid grid-cols-2 gap-1.5 mb-2">
                <button
                  type="button"
                  onClick={handleSelectWalkIn}
                  className="flex items-center gap-2 p-2 rounded-xl text-left hover:bg-brand-50 text-slate-700 text-xs font-semibold border border-dashed border-slate-200 hover:border-brand-300 transition-colors"
                >
                  <Users className="w-4 h-4 text-brand-600" />
                  <div>
                    <div className="font-bold text-slate-900">Walk-in Customer</div>
                    <div className="text-[10px] text-slate-400">9999999999</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsCustomerDropdownOpen(false);
                    setQuickCustomer({
                      customerName: customerName.trim(),
                      mobileNumber: customerMobile.trim(),
                      address: ''
                    });
                    setIsQuickAddOpen(true);
                  }}
                  className="flex items-center gap-2 p-2 rounded-xl text-left hover:bg-emerald-50 text-slate-700 text-xs font-semibold border border-dashed border-slate-200 hover:border-emerald-300 transition-colors"
                >
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold text-slate-900">+ Add New Customer</div>
                    <div className="text-[10px] text-slate-400">Save to customer records</div>
                  </div>
                </button>
              </div>

              {/* Matching Customers List */}
              {matchingCustomers.length > 0 ? (
                matchingCustomers.map((cust) => (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => handleSelectCustomer(cust)}
                    className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 text-left transition-colors text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 font-bold flex items-center justify-center">
                        {cust.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{cust.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{cust.mobileNumber}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-400 text-[10px]">Total Purchases</div>
                      <div className="font-bold text-slate-800 font-mono">
                        ₹{parseFloat(cust.totalPurchases || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="py-4 text-center text-slate-400 text-xs">
                  {debouncedCustomerQuery.trim() ? 'No existing customers match this query.' : 'Type name or phone number to search customers.'}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: Left Cart / Right Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Scan Bar + Product Table + Payment Methods (8 cols) */}
        <div className="lg:col-span-8 space-y-4 flex flex-col">
          
          {/* Scan Bar / Product Search */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3 shadow-sm flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full" ref={searchContainerRef}>
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <BarcodeIcon className="h-5 w-5 text-brand-600" />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onFocus={() => setIsDropdownOpen(true)}
                onClick={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && search.trim()) {
                    e.preventDefault();
                    const trimmed = search.trim();
                    const exactMatch = searchResults.find(p => 
                      p.barcode === trimmed || p.productCode === trimmed || (p.sku && p.sku === trimmed)
                    );
                    if (exactMatch) {
                      handleAddToCart(exactMatch);
                      return;
                    }
                    try {
                      const res = await getProductByBarcode(trimmed);
                      if (res?.data?.product) {
                        handleAddToCart(res.data.product);
                        return;
                      }
                    } catch {
                      if (searchResults.length === 1) {
                        handleAddToCart(searchResults[0]);
                      } else {
                        toast.error(`Barcode / SKU "${trimmed}" not found in inventory`);
                      }
                    }
                  }
                }}
                className="block w-full pl-11 pr-10 py-2.5 border border-slate-200 rounded-xl bg-slate-50/70 text-slate-900 placeholder-slate-400 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 focus:bg-white transition-all"
                placeholder="Scan Barcode or Search Product (Name, SKU, Fabric, Color)... [Ctrl+F]"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                {isSearching ? (
                  <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 text-slate-400" />
                )}
              </div>

              {/* Autocomplete Dropdown */}
              {isDropdownOpen && (
                <div className="absolute z-50 left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {isSearching ? (
                    <div className="p-6 text-center text-slate-500 flex items-center justify-center gap-2 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                      <span>Searching inventory...</span>
                    </div>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={Number(product.stockQuantity) <= 0 && product.itemType !== 'Service'}
                        className="w-full text-left p-3 hover:bg-brand-50/50 transition-colors flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed group"
                      >
                        <div className="flex flex-col min-w-0 pr-4">
                          <div className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors text-sm flex items-center gap-2 flex-wrap">
                            <span>{product.productName}</span>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                              {product.productCode}
                            </span>
                            {product.barcode && (
                              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/50">
                                || | {product.barcode}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                            <span>{product.category || 'Textile'}</span>
                            {product.color && <span>• Color: <strong className="text-slate-700">{product.color}</strong></span>}
                            {product.size && <span>• Size/Cut: <strong className="text-slate-700">{product.size}</strong></span>}
                            <span>• Unit: <strong className="text-slate-700">{product.unit || 'Pcs'}</strong></span>
                            <span>• Stock: <strong className={Number(product.stockQuantity) > 0 ? 'text-emerald-600' : 'text-rose-500'}>{product.stockQuantity}</strong></span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-base font-extrabold text-brand-600">₹{parseFloat(product.sellingPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                          <div className="text-[10px] font-bold text-slate-400 uppercase group-hover:text-brand-700 mt-0.5">
                            + Select Item
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="p-6 text-center text-slate-500 flex flex-col items-center">
                      <Package className="w-7 h-7 text-slate-300 mb-2" />
                      <p className="text-sm font-semibold text-slate-700">No products found</p>
                      <p className="text-xs text-slate-400 mt-1">Try another keyword or scan barcode</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/products/new"
              target="_blank"
              className="w-full sm:w-auto px-4 py-2.5 bg-brand-600 text-white rounded-xl font-bold text-xs hover:bg-brand-700 transition-all shadow-sm shadow-brand-600/20 flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Product</span>
            </Link>
          </div>

          {/* Cart Table Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[350px]">
            <div className="hidden md:block overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-3 pl-4 w-12 text-center">#</th>
                    <th className="p-3">Product Details</th>
                    <th className="p-3 text-center">Color</th>
                    <th className="p-3 text-center">Size</th>
                    <th className="p-3 text-center w-36">Qty & Unit</th>
                    <th className="p-3 text-right">Rate (₹)</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                    <th className="p-3 pr-4 text-center w-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-800">
                  {cart.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-20 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                          <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center mb-3 text-slate-300">
                            <ShoppingCart className="w-8 h-8 stroke-[1.5]" />
                          </div>
                          <p className="font-bold text-slate-600 text-base">Your cart is empty</p>
                          <p className="text-xs text-slate-400 mt-1">Scan barcode or search products above to add garments or fabric rolls to the invoice.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    cart.map((item, idx) => {
                      const itemRate = parseFloat(item.product.sellingPrice);
                      const itemAmount = itemRate * item.quantity;
                      return (
                        <tr key={item.product.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3 pl-4 text-center font-mono text-xs text-slate-400 font-semibold">{idx + 1}</td>
                          <td className="p-3 max-w-[220px]">
                            <div className="font-bold text-slate-900 truncate">{item.product.productName}</div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-2">
                              <span>SKU: {item.product.productCode}</span>
                              {item.product.barcode && <span>| BC: {item.product.barcode}</span>}
                            </div>
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-700">
                            {item.product.color || <span className="text-slate-300">-</span>}
                          </td>
                          <td className="p-3 text-center font-semibold text-slate-700">
                            {item.product.size || <span className="text-slate-300">-</span>}
                          </td>
                          
                          {/* Qty with Unit Sublabel */}
                          <td className="p-3 text-center">
                            <div className="flex flex-col items-center">
                              <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50/80 p-0.5">
                                <button
                                  type="button"
                                  onClick={() => incrementQty(item.product.id, -1)}
                                  className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors shadow-sm"
                                  title="Decrease quantity"
                                >
                                  <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                                <input
                                  type="number"
                                  step="0.01"
                                  value={item.quantity}
                                  onChange={(e) => updateQuantity(item.product.id, e.target.value)}
                                  className="w-12 text-center text-xs font-mono font-extrabold text-slate-900 bg-transparent border-0 focus:outline-none focus:ring-0 p-0 tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => incrementQty(item.product.id, 1)}
                                  disabled={item.quantity >= Number(item.product.stockQuantity) && item.product.itemType !== 'Service'}
                                  className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors shadow-sm disabled:opacity-30 disabled:hover:bg-transparent"
                                  title="Increase quantity"
                                >
                                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                </button>
                              </div>
                              <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">
                                ({item.product.unit || 'Pcs'})
                              </span>
                            </div>
                          </td>

                          <td className="p-3 text-right font-mono text-slate-800 font-bold tabular-nums">
                            ₹{itemRate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right font-mono font-black text-brand-600 tabular-nums text-base">
                            ₹{itemAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 pr-4 text-center">
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product.id)}
                              className="w-8 h-8 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors mx-auto"
                              title="Delete item"
                            >
                              <Trash2 className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Responsive Card View */}
            <div className="block md:hidden flex-1 p-3.5 bg-slate-50/60">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                    <div className="w-16 h-16 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-3 text-slate-300">
                      <ShoppingCart className="w-8 h-8 stroke-[1.5]" />
                    </div>
                    <p className="font-bold text-slate-600 text-base">Your cart is empty</p>
                    <p className="text-xs text-slate-400 mt-1 px-4">Scan barcode or search products above to add garments or fabric rolls to the invoice.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {cart.map((item, idx) => {
                    const itemRate = parseFloat(item.product.sellingPrice);
                    const itemAmount = itemRate * item.quantity;
                    return (
                      <div
                        key={item.product.id}
                        className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden flex flex-col gap-3.5"
                      >
                        {/* Header: Item Index + Name + Delete Action */}
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                          <div className="flex items-start gap-2.5 flex-1 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-brand-50 text-brand-600 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h4 className="font-extrabold text-slate-900 text-base leading-tight truncate">
                                {item.product.productName}
                              </h4>
                              <div className="text-[11px] text-slate-500 font-mono mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-semibold">
                                  SKU: {item.product.productCode}
                                </span>
                                {item.product.barcode && (
                                  <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-semibold">
                                    BC: {item.product.barcode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center transition-colors shrink-0 shadow-sm"
                            title="Delete item"
                          >
                            <Trash2 className="w-4 h-4 stroke-[2.5]" />
                          </button>
                        </div>

                        {/* Middle Row: Color, Size & Rate */}
                        <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-slate-50/80 rounded-xl border border-slate-100/80 text-center">
                          <div>
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Color</span>
                            <span className="text-xs font-bold text-slate-700 truncate block">
                              {item.product.color || <span className="text-slate-300 font-normal">-</span>}
                            </span>
                          </div>
                          <div className="border-x border-slate-200/60">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Size</span>
                            <span className="text-xs font-bold text-slate-700 truncate block">
                              {item.product.size || <span className="text-slate-300 font-normal">-</span>}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Rate</span>
                            <span className="text-xs font-mono font-extrabold text-slate-800 tabular-nums block">
                              ₹{itemRate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>

                        {/* Footer Row: Quantity Adjuster & Total Amount */}
                        <div className="flex items-center justify-between gap-3 pt-0.5">
                          <div className="flex flex-col items-start">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                              Quantity ({item.product.unit || 'Pcs'})
                            </span>
                            <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1 shadow-sm">
                              <button
                                type="button"
                                onClick={() => incrementQty(item.product.id, -1)}
                                className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors shadow-sm"
                                title="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                              <input
                                type="number"
                                step="0.01"
                                value={item.quantity}
                                onChange={(e) => updateQuantity(item.product.id, e.target.value)}
                                className="w-12 text-center text-xs font-mono font-extrabold text-slate-900 bg-transparent border-0 focus:outline-none focus:ring-0 p-0 tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => incrementQty(item.product.id, 1)}
                                disabled={item.quantity >= Number(item.product.stockQuantity) && item.product.itemType !== 'Service'}
                                className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors shadow-sm disabled:opacity-30 disabled:hover:bg-transparent"
                                title="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            </div>
                          </div>

                          <div className="text-right flex flex-col items-end justify-center">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Total Amount</span>
                            <span className="text-lg font-mono font-black text-brand-600 tabular-nums tracking-tight">
                              ₹{itemAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Table Footer Actions */}
            <div className="p-3 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={handleClearCart}
                disabled={cart.length === 0}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 bg-white shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Clear Cart</span>
              </button>
              <span className="text-xs font-bold text-slate-500">
                Cart count: <span className="text-brand-600">{cart.length} unique items</span>
              </span>
            </div>
          </div>

          {/* Bottom Card: Customer Notes & Payment Mode */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Customer Notes */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-brand-600" />
                <span>Customer / Bill Notes</span>
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes, warranty terms, or tailor adjustment specifications..."
                className="block w-full flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/60 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 resize-none"
              />
            </div>

            {/* Payment Mode Tiles */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-col">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Payment Mode
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 flex-1 items-center">
                {PAYMENT_MODES.map((mode) => {
                  const IconComp = mode.icon;
                  const isActive = paymentMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setPaymentMode(mode.id);
                        setPaidAmountInput(mode.id === 'Credit' ? 0 : null);
                      }}
                      className={`h-full flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all gap-1 text-center ${
                        isActive
                          ? mode.id === 'Credit'
                            ? 'border-gold-500 bg-gold-50 text-gold-700 font-bold shadow-sm'
                            : 'border-brand-600 bg-brand-50/70 text-brand-700 font-bold shadow-sm'
                          : 'border-slate-200/80 bg-slate-50/40 text-slate-600 font-medium hover:border-slate-300 hover:bg-slate-100/50'
                      }`}
                    >
                      <IconComp className={`w-4 h-4 ${isActive ? (mode.id === 'Credit' ? 'text-gold-600' : 'text-brand-600 stroke-[2.5]') : 'text-slate-500'}`} />
                      <span className="text-[11px] leading-tight">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: Invoice Summary & Quick Actions (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col space-y-6 sticky top-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-black text-slate-900 tracking-tight">Invoice Summary</h2>
            <p className="text-xs text-slate-400 mt-0.5">Real-time calculations for textile billing</p>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between items-center text-slate-600 font-medium">
              <span>Total Items</span>
              <span className="font-bold text-slate-900 font-mono text-base">{totalItemsCount}</span>
            </div>

            <div className="flex justify-between items-center text-slate-600 font-medium">
              <span>Total Qty</span>
              <span className="font-bold text-slate-900 font-mono text-base">
                {totalQtyCount.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-600 font-medium pt-2 border-t border-slate-100">
              <span>Sub Total</span>
              <span className="font-bold text-slate-900 font-mono text-base">
                ₹ {subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Discount Input */}
            <div className="flex justify-between items-center text-slate-600 font-medium">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Discount (₹)</span>
              <div className="relative w-28">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={discount === 0 ? '' : discount}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="block w-full text-right px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 tabular-nums"
                />
              </div>
            </div>

            {/* GST Tax Breakdown if GST Invoice */}
            {isGstInvoice && cartTotalTax > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs bg-slate-50/60 p-2.5 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center text-slate-500">
                  <span>Taxable Base</span>
                  <span className="font-mono font-bold text-slate-700">
                    ₹ {cartTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                {isInterState ? (
                  <div className="flex justify-between items-center text-amber-700">
                    <span>IGST</span>
                    <span className="font-mono font-bold">
                      ₹ {cartIgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-center text-emerald-700">
                      <span>CGST</span>
                      <span className="font-mono font-bold">
                        ₹ {cartCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-emerald-700">
                      <span>SGST</span>
                      <span className="font-mono font-bold">
                        ₹ {cartSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between items-center font-bold text-slate-800 pt-1 border-t border-slate-200/60">
                  <span>Total Tax</span>
                  <span className="font-mono text-brand-700">
                    ₹ {cartTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}

            {/* Total Amount Display */}
            <div className="pt-5 border-t-2 border-dashed border-slate-200 flex justify-between items-center bg-brand-50/50 p-4 rounded-2xl border border-brand-200 border-l-4 border-l-gold-500 mt-2">
              <div>
                <span className="text-xs font-black uppercase text-brand-900 block tracking-wider">Total Amount</span>
                <span className="text-[11px] text-slate-500 font-medium">Inclusive of all taxes & rates</span>
              </div>
              <span className="text-3xl font-black text-brand-600 font-mono tracking-tight tabular-nums">
                ₹ {totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Credit / Partial Payment Khata Box */}
            {(selectedCustomerId || paymentMode === 'Credit') && (
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 uppercase tracking-wider">Paid Now (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={totalAmount}
                    value={paidAmountInput === null ? totalAmount : paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="w-28 text-right px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-bold text-emerald-700"
                  />
                </div>
                {(() => {
                  const paidVal = paidAmountInput !== null ? Number(paidAmountInput || 0) : (paymentMode === 'Credit' ? 0 : totalAmount);
                  const dueVal = Math.max(0, Number((totalAmount - paidVal).toFixed(2)));
                  const payStat = dueVal === 0 ? 'PAID' : (paidVal > 0 ? 'PARTIALLY_PAID' : 'DUE');
                  return (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-semibold">Khata Due:</span>
                        <div className="flex items-center gap-2">
                          <span className={`font-mono font-black ${dueVal > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                            ₹ {dueVal.toFixed(2)}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            payStat === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                            payStat === 'PARTIALLY_PAID' ? 'bg-amber-100 text-amber-700' :
                            'bg-rose-100 text-rose-700'
                          }`}>{payStat}</span>
                        </div>
                      </div>
                      {dueVal > 0 && (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-slate-500">Due Date (Optional):</span>
                          <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]"
                          />
                        </div>
                      )}
                      {selectedCustomerObj && (
                        <div className="pt-1 border-t border-slate-200/80 flex justify-between text-[11px] text-slate-500">
                          <span>Prev. Khata Due: ₹{Number(selectedCustomerObj.outstandingBalance || 0).toFixed(2)}</span>
                          {selectedCustomerObj.creditLimit !== null && selectedCustomerObj.creditLimit !== undefined && (
                            <span>Limit: ₹{Number(selectedCustomerObj.creditLimit).toFixed(0)}</span>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-4 space-y-3">
            <button
              type="button"
              onClick={() => handleSaveInvoice(true)}
              disabled={cart.length === 0 || createMutation.isPending}
              className="w-full py-3.5 bg-brand-600 text-white rounded-xl font-bold text-base hover:bg-brand-700 transition-all shadow-md shadow-brand-600/20 hover:shadow-lg flex items-center justify-center gap-2.5 disabled:opacity-40 disabled:pointer-events-none group"
              title="Shortcut: F9"
            >
              {createMutation.isPending && shouldPrint ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Printer className="w-5 h-5 stroke-[2.5]" />
              )}
              <span>Save & Print (F9)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveInvoice(false)}
              disabled={cart.length === 0 || createMutation.isPending}
              className="w-full py-3 bg-brand-50 border border-brand-200 text-brand-700 rounded-xl font-bold text-sm hover:bg-brand-100 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none shadow-sm"
              title="Shortcut: F8"
            >
              {createMutation.isPending && !shouldPrint ? (
                <Loader2 className="w-4 h-4 animate-spin text-brand-700" />
              ) : (
                <Save className="w-4 h-4 text-brand-700" />
              )}
              <span>Save Bill (F8)</span>
            </button>
          </div>
        </div>

      </div>

      {/* Quick Add Customer Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                Quick Add Customer
              </h2>
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickCustomer.customerName.trim() || !quickCustomer.mobileNumber.trim()) {
                  toast.error('Customer name and mobile number are required');
                  return;
                }
                quickCustomerMutation.mutate(quickCustomer);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={quickCustomer.customerName}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, customerName: e.target.value })}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={quickCustomer.mobileNumber}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, mobileNumber: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Address / City (Optional)
                </label>
                <input
                  type="text"
                  value={quickCustomer.address}
                  onChange={(e) => setQuickCustomer({ ...quickCustomer, address: e.target.value })}
                  placeholder="e.g. MG Road, Bengaluru"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quickCustomerMutation.isPending}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:opacity-50"
                >
                  {quickCustomerMutation.isPending ? 'Saving...' : 'Save & Attach to Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOOTER: Keyboard Shortcuts Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-brand-900 text-slate-200 py-2 px-6 shadow-2xl z-40 border-t border-brand-700 flex items-center justify-between text-xs overflow-x-auto whitespace-nowrap">
        <div className="flex items-center gap-4 sm:gap-6 font-medium">
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 rounded bg-brand-600 text-white font-mono font-bold text-[11px] shadow">F9</kbd>
            <span>Save & Print</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-mono font-bold text-[11px] shadow">F8</kbd>
            <span>Save Bill</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-mono font-bold text-[11px] shadow">F7</kbd>
            <span>Recent Bills</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-mono font-bold text-[11px] shadow">Ctrl+F</kbd>
            <span>Search Product</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-2 py-0.5 rounded bg-slate-700 text-slate-200 font-mono font-bold text-[11px] shadow">Esc</kbd>
            <span>Clear Cart / Close</span>
          </div>
        </div>

        <div className="font-mono text-[11px] font-bold text-slate-400 hidden md:block">
          Fruition Innovix POS v2.5
        </div>
      </div>
    </div>
  );
};

export default Billing;
