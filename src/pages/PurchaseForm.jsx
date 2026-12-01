import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Plus, Trash2, Save, Building2, Package, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getProducts } from '../services/productService';
import { createPurchase } from '../services/purchaseService';
import { searchSuppliers, createSupplier } from '../services/supplierService';

const PurchaseForm = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: productsData } = useQuery({
    queryKey: ['products-for-purchase'],
    queryFn: () => getProducts(1, 1000, '')
  });
  const availableProducts = productsData?.data?.products || [];

  const { data: suppliersData } = useQuery({
    queryKey: ['suppliers-for-purchase'],
    queryFn: () => searchSuppliers('')
  });
  const availableSuppliers = suppliersData?.data?.suppliers || [];

  const [idempotencyKey] = useState(() => `pur-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  const [formData, setFormData] = useState({
    supplierId: '',
    supplierName: '',
    supplierInvoiceNumber: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    paymentStatus: 'PAID',
    paymentMethod: 'Cash',
    transactionReference: '',
    paidAmount: null, // null means auto-sync with paymentStatus
    discount: 0,
    taxAmount: 0,
    notes: '',
  });

  const [items, setItems] = useState([
    { productId: '', quantity: 1, purchasePrice: 0 }
  ]);

  // Quick Supplier Creation Modal
  const [isQuickSupplierOpen, setIsQuickSupplierOpen] = useState(false);
  const [quickSupplier, setQuickSupplier] = useState({
    supplierName: '',
    businessName: '',
    mobileNumber: '',
    gstin: '',
    address: ''
  });

  const quickSupplierMutation = useMutation({
    mutationFn: createSupplier,
    onSuccess: (res) => {
      const sup = res?.data?.supplier;
      toast.success(`Supplier "${sup.supplierName}" created`);
      queryClient.invalidateQueries(['suppliers-for-purchase']);
      queryClient.invalidateQueries(['suppliers']);
      setFormData(prev => ({
        ...prev,
        supplierId: sup.id,
        supplierName: sup.businessName ? `${sup.supplierName} (${sup.businessName})` : sup.supplierName
      }));
      setIsQuickSupplierOpen(false);
      setQuickSupplier({ supplierName: '', businessName: '', mobileNumber: '', gstin: '', address: '' });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to create supplier');
    }
  });

  const purchaseMutation = useMutation({
    mutationFn: createPurchase,
    onSuccess: () => {
      toast.success('Purchase recorded and stock/balances updated successfully!');
      queryClient.invalidateQueries(['purchases']);
      queryClient.invalidateQueries(['suppliers']);
      queryClient.invalidateQueries(['dashboardStats']);
      navigate('/purchases');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to record purchase');
    }
  });

  const handleSupplierSelect = (supId) => {
    if (!supId) {
      setFormData(prev => ({ ...prev, supplierId: '', supplierName: '' }));
      return;
    }
    const sup = availableSuppliers.find(s => s.id === supId);
    if (sup) {
      setFormData(prev => ({
        ...prev,
        supplierId: sup.id,
        supplierName: sup.businessName ? `${sup.supplierName} (${sup.businessName})` : sup.supplierName
      }));
    }
  };

  const handleProductChange = (index, productId) => {
    const selectedProd = availableProducts.find(p => p.id === productId);
    const newItems = [...items];
    newItems[index].productId = productId;
    if (selectedProd) {
      newItems[index].purchasePrice = parseFloat(selectedProd.purchasePrice || 0);
    }
    setItems(newItems);
  };

  const handleQuantityChange = (index, value) => {
    const newItems = [...items];
    newItems[index].quantity = parseFloat(value) || 0;
    setItems(newItems);
  };

  const handlePriceChange = (index, value) => {
    const newItems = [...items];
    newItems[index].purchasePrice = parseFloat(value) || 0;
    setItems(newItems);
  };

  const addItemRow = () => {
    setItems([...items, { productId: '', quantity: 1, purchasePrice: 0 }]);
  };

  const removeItemRow = (index) => {
    if (items.length === 1) {
      toast.error('Purchase must have at least one product item');
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((acc, item) => acc + (Number(item.quantity || 0) * Number(item.purchasePrice || 0)), 0);
  const discountVal = Number(formData.discount || 0);
  const taxVal = Number(formData.taxAmount || 0);
  const totalAmount = Math.max(0, Number((subtotal - discountVal + taxVal).toFixed(2)));

  // Effective paid amount calculation
  const effectivePaidAmount = formData.paidAmount !== null
    ? Math.min(totalAmount, Math.max(0, Number(formData.paidAmount || 0)))
    : (formData.paymentStatus === 'UNPAID' ? 0 : totalAmount);

  const outstandingAmount = Math.max(0, Number((totalAmount - effectivePaidAmount).toFixed(2)));
  const computedStatus = outstandingAmount === 0 ? 'PAID' : (effectivePaidAmount > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

  useEffect(() => {
    if (formData.paymentStatus === 'PAID') {
      setFormData(prev => ({ ...prev, paidAmount: null }));
    } else if (formData.paymentStatus === 'UNPAID') {
      setFormData(prev => ({ ...prev, paidAmount: 0 }));
    }
  }, [formData.paymentStatus]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.supplierId && !formData.supplierName.trim()) {
      toast.error('Please select a supplier or enter a supplier name');
      return;
    }

    const invalidItem = items.find(it => !it.productId || it.quantity <= 0);
    if (invalidItem) {
      toast.error('Please ensure all items have a selected product and valid quantity (> 0)');
      return;
    }

    if (effectivePaidAmount > totalAmount) {
      toast.error('Amount paid cannot exceed net purchase total');
      return;
    }

    const payload = {
      supplierId: formData.supplierId || null,
      supplierName: formData.supplierName.trim(),
      supplierInvoiceNumber: formData.supplierInvoiceNumber.trim() || null,
      purchaseDate: formData.purchaseDate,
      dueDate: formData.dueDate || null,
      discount: discountVal,
      taxAmount: taxVal,
      paidAmount: effectivePaidAmount,
      paymentStatus: computedStatus,
      paymentMethod: formData.paymentMethod,
      transactionReference: formData.transactionReference.trim() || null,
      idempotencyKey,
      notes: formData.notes,
      items: items.map(it => ({
        productId: it.productId,
        quantity: Number(it.quantity),
        purchasePrice: Number(it.purchasePrice)
      }))
    };

    purchaseMutation.mutate(payload);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/purchases" className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Record Inward Purchase</h1>
          <p className="text-xs text-slate-500">Select or register a supplier, update stock, and record payable balance.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-brand-600" />
              Supplier & Bill Details
            </h2>
            <button
              type="button"
              onClick={() => setIsQuickSupplierOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-xl text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" /> New Supplier
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Registered Supplier</label>
              <select
                value={formData.supplierId}
                onChange={(e) => handleSupplierSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              >
                <option value="">-- Select Registered Supplier (or type ad-hoc below) --</option>
                {availableSuppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.supplierName} {s.businessName ? `(${s.businessName})` : ''} - {s.mobileNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Supplier Name Display *</label>
              <input
                type="text"
                required
                value={formData.supplierName}
                onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
                placeholder="e.g. Apex Textiles Ltd"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Supplier Invoice / Ref #</label>
              <input
                type="text"
                value={formData.supplierInvoiceNumber}
                onChange={(e) => setFormData({ ...formData, supplierInvoiceNumber: e.target.value })}
                placeholder="e.g. V-INV-2091"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Purchase Date *</label>
              <input
                type="date"
                required
                value={formData.purchaseDate}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Due Date (If Credit)</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Mode</label>
              <select
                value={formData.paymentStatus}
                onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="PAID">Full Paid Immediately</option>
                <option value="PARTIALLY_PAID">Partial Payment</option>
                <option value="UNPAID">Credit / Unpaid (Pay Later)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Method</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cheque">Cheque</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Items Table */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Package className="w-4 h-4 text-brand-600" /> Products Inward List
            </h2>
            <button
              type="button"
              onClick={addItemRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-xl text-xs font-bold"
            >
              <Plus className="w-4 h-4" /> Add Product Line
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3 w-1/2">Product *</th>
                  <th className="p-3 text-center w-28">Quantity *</th>
                  <th className="p-3 text-right w-36">Purchase Rate (₹)</th>
                  <th className="p-3 text-right w-36">Line Total (₹)</th>
                  <th className="p-3 text-center w-14"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const lineTotal = Number((Number(item.quantity || 0) * Number(item.purchasePrice || 0)).toFixed(2));
                  return (
                    <tr key={idx}>
                      <td className="p-3">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => handleProductChange(idx, e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                        >
                          <option value="">-- Choose Product --</option>
                          {availableProducts.map((prod) => (
                            <option key={prod.id} value={prod.id}>
                              {prod.productName} ({prod.productCode}) - Stock: {prod.stockQuantity} {prod.unit}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(idx, e.target.value)}
                          className="w-full text-center px-2 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={item.purchasePrice}
                          onChange={(e) => handlePriceChange(idx, e.target.value)}
                          className="w-full text-right px-2 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold"
                        />
                      </td>
                      <td className="p-3 text-right font-bold text-slate-900 font-mono text-sm">₹{lineTotal.toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <button type="button" onClick={() => removeItemRow(idx)} className="p-1.5 text-slate-400 hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary & Settlement */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Notes / Remarks</label>
            <textarea
              rows="3"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Vehicle number, batch notes, credit terms..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            {effectivePaidAmount > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Reference / UTR (Optional)</label>
                <input
                  type="text"
                  value={formData.transactionReference}
                  onChange={(e) => setFormData({ ...formData, transactionReference: e.target.value })}
                  placeholder="UTR / Cheque / Ref #"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Gross Subtotal:</span>
              <span className="font-mono font-bold text-slate-900">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-600">Discount (₹):</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.discount}
                onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                className="w-32 text-right px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-600">Tax / Freight (₹):</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.taxAmount}
                onChange={(e) => setFormData({ ...formData, taxAmount: e.target.value })}
                className="w-32 text-right px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-base font-bold text-slate-900">Net Purchase Total:</span>
              <span className="text-2xl font-extrabold text-brand-600 font-mono">₹{totalAmount.toFixed(2)}</span>
            </div>

            <div className="flex justify-between items-center text-sm pt-2 border-t border-slate-100">
              <span className="font-bold text-slate-700">Amount Paid Today (₹):</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max={totalAmount}
                value={formData.paidAmount === null ? totalAmount : formData.paidAmount}
                onChange={(e) => {
                  const val = parseFloat(e.target.value || 0);
                  setFormData(prev => ({
                    ...prev,
                    paidAmount: val,
                    paymentStatus: val >= totalAmount ? 'PAID' : (val > 0 ? 'PARTIALLY_PAID' : 'UNPAID')
                  }));
                }}
                className="w-36 text-right px-3 py-1.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-emerald-700"
              />
            </div>

            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
              <div>
                <span className="text-slate-500">Outstanding Payable:</span>
                <span className={`ml-2 font-mono font-black text-sm ${outstandingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  ₹{outstandingAmount.toFixed(2)}
                </span>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                computedStatus === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                computedStatus === 'PARTIALLY_PAID' ? 'bg-amber-100 text-amber-700' :
                'bg-rose-100 text-rose-700'
              }`}>
                {computedStatus}
              </span>
            </div>

            <div className="pt-3 flex justify-end gap-3">
              <button type="button" onClick={() => navigate('/purchases')} className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600">
                Cancel
              </button>
              <button
                type="submit"
                disabled={purchaseMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-600/20 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {purchaseMutation.isPending ? 'Saving...' : 'Confirm & Inward Stock'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Inline Quick Supplier Modal */}
      {isQuickSupplierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Quick Register Supplier</h3>
              <button onClick={() => setIsQuickSupplierOpen(false)} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Supplier Name *</label>
                <input
                  type="text"
                  value={quickSupplier.supplierName}
                  onChange={(e) => setQuickSupplier({ ...quickSupplier, supplierName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Business Name</label>
                <input
                  type="text"
                  value={quickSupplier.businessName}
                  onChange={(e) => setQuickSupplier({ ...quickSupplier, businessName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  value={quickSupplier.mobileNumber}
                  onChange={(e) => setQuickSupplier({ ...quickSupplier, mobileNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">GSTIN (Optional)</label>
                <input
                  type="text"
                  maxLength={15}
                  value={quickSupplier.gstin}
                  onChange={(e) => setQuickSupplier({ ...quickSupplier, gstin: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono uppercase"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsQuickSupplierOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
                <button
                  type="button"
                  onClick={() => {
                    if (!quickSupplier.supplierName.trim() || !quickSupplier.mobileNumber.trim()) {
                      toast.error('Supplier Name and Mobile Number are required');
                      return;
                    }
                    quickSupplierMutation.mutate(quickSupplier);
                  }}
                  disabled={quickSupplierMutation.isPending}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold"
                >
                  {quickSupplierMutation.isPending ? 'Saving...' : 'Save & Select'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchaseForm;
