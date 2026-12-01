import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { Loader2, ArrowLeft, Scissors, Tag, Layers, Barcode as BarcodeIcon, RefreshCw, ShieldCheck, Percent } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createProduct, updateProduct, getProduct } from '../services/productService';

const generateEanBarcode = () => {
  const randomDigits = Math.floor(1000000000 + Math.random() * 9000000000).toString().substring(0, 10);
  return `890${randomDigits}`;
};

const TEXTILE_UNITS = [
  { value: 'Pcs', label: 'Pcs (Pieces / Garments)' },
  { value: 'Meters', label: 'Meters (Fabrics / Rolls)' },
  { value: 'Yards', label: 'Yards (Suiting / Shirting)' },
  { value: 'Sets', label: 'Sets (Combo / Suit Sets)' },
  { value: 'Pairs', label: 'Pairs' },
  { value: 'Rolls', label: 'Rolls (Whole Fabric Roll)' },
];

const TEXTILE_CATEGORIES = [
  "Sarees & Ethnic Wear",
  "Men's Readymade",
  "Women's Readymade",
  "Kids & Infants Wear",
  "Unstitched Fabrics & Suiting",
  "Silk & Designer Wear",
  "Home Furnishings & Towels",
  "Innerwear & Accessories"
];

const COMMON_FABRICS = [
  "Pure Silk",
  "100% Cotton",
  "Linen",
  "Chiffon & Georgette",
  "Rayon",
  "Polyester Blend",
  "Denim",
  "Velvet",
  "Khadi / Handloom"
];

const COMMON_SIZES = [
  "Free Size",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2.5 Meters",
  "Unstitched"
];

export const GST_RATE_OPTIONS = [
  { value: 0, label: '0% (Exempt / Khadi)' },
  { value: 0.1, label: '0.1% (Special Export / Gemstones)' },
  { value: 0.25, label: '0.25% (Rough Precious Stones)' },
  { value: 1.5, label: '1.5% (Precious Stones)' },
  { value: 3, label: '3% (Gold & Silver Jewellery)' },
  { value: 5, label: '5% (Apparel / Fabric <= ₹1,000)' },
  { value: 6, label: '6% (Special Composition)' },
  { value: 12, label: '12% (Apparel / Fabric > ₹1,000)' },
  { value: 18, label: '18% (Standard Textile / Synthetic)' },
  { value: 28, label: '28% (Luxury & High-end Items)' },
];

const productSchema = z.object({
  productName: z.string().min(2, 'Product Name is required'),
  productCode: z.string().min(1, 'Product Code / SKU is required'),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  subCategory: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
  fabricType: z.string().optional().nullable(),
  unit: z.string().default('Pcs'),
  purchasePrice: z.number({ invalid_type_error: "Must be a valid number" }).min(0, 'Purchase price cannot be negative').default(0),
  sellingPrice: z.number({ invalid_type_error: "Must be a valid number" }).min(0, 'Selling price cannot be negative'),
  stockQuantity: z.number({ invalid_type_error: "Must be a valid number" }).min(0, 'Stock quantity cannot be negative'),
  minimumStockLevel: z.number().min(0, 'Minimum stock cannot be negative').default(5),
  reorderQuantity: z.number().min(0, 'Reorder quantity cannot be negative').default(10),
  description: z.string().optional().nullable(),
  // GST Fields
  hsnCode: z.string().optional().nullable(),
  gstRate: z.number().min(0).max(100).default(0),
  taxInclusive: z.boolean().default(true),
});

const ProductForm = () => {
  const { id } = useParams();
  const isEditing = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: {
      productName: '',
      productCode: '',
      sku: '',
      barcode: generateEanBarcode(),
      category: '',
      subCategory: '',
      color: '',
      size: 'Free Size',
      fabricType: '',
      unit: 'Pcs',
      purchasePrice: 0,
      sellingPrice: 0,
      stockQuantity: 10,
      minimumStockLevel: 5,
      reorderQuantity: 10,
      description: '',
      hsnCode: '',
      gstRate: 0,
      taxInclusive: true,
    }
  });

  const watchedSellingPrice = watch('sellingPrice') || 0;
  const watchedGstRate = watch('gstRate') || 0;
  const watchedTaxInclusive = watch('taxInclusive');

  // Query product data when editing
  const { data: productData, isLoading: isLoadingProduct } = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id),
    enabled: isEditing,
  });

  useEffect(() => {
    if (productData?.data?.product) {
      const p = productData.data.product;
      reset({
        ...p,
        sku: p.sku || p.productCode || '',
        purchasePrice: parseFloat(p.purchasePrice || 0),
        sellingPrice: parseFloat(p.sellingPrice || 0),
        stockQuantity: parseFloat(p.stockQuantity || 0),
        minimumStockLevel: parseFloat(p.minimumStockLevel ?? 5),
        reorderQuantity: parseFloat(p.reorderQuantity ?? 10),
        gstRate: parseFloat(p.gstRate || 0),
        taxInclusive: p.taxInclusive !== undefined ? Boolean(p.taxInclusive) : true,
        hsnCode: p.hsnCode || '',
      });
    }
  }, [productData, reset]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      toast.success('Product created successfully');
      navigate('/products');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to create product');
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      toast.success('Product updated successfully');
      navigate('/products');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update product');
    }
  });

  const onSubmit = (data) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleRegenerateBarcode = () => {
    setValue('barcode', generateEanBarcode(), { shouldDirty: true });
    toast.success('New EAN-13 barcode code assigned');
  };

  // Live tax preview calculation
  const sp = parseFloat(watchedSellingPrice) || 0;
  const rate = parseFloat(watchedGstRate) || 0;
  let previewTaxable = sp;
  let previewTax = 0;
  let previewFinal = sp;

  if (rate > 0) {
    if (watchedTaxInclusive) {
      previewTaxable = Number((sp / (1 + (rate / 100))).toFixed(2));
      previewTax = Number((sp - previewTaxable).toFixed(2));
      previewFinal = sp;
    } else {
      previewTaxable = sp;
      previewTax = Number((sp * (rate / 100)).toFixed(2));
      previewFinal = Number((sp + previewTax).toFixed(2));
    }
  }

  if (isLoadingProduct) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/products"
            className="p-2 border border-slate-200 rounded-xl hover:bg-white text-slate-600 hover:text-slate-900 transition-colors shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isEditing ? 'Edit Textile Item' : 'New Product Registration'}
            </h1>
            <p className="text-slate-500 text-xs">
              Manage product codes, barcode identifiers, GST classification, and retail rates.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Identifiers */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-semibold border-b border-slate-100 pb-3">
            <BarcodeIcon className="w-4 h-4 text-emerald-700" />
            <span>Product identity & barcode</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Product Name <span className="text-rose-500">*</span>
              </label>
              <input
                {...register('productName')}
                type="text"
                placeholder="e.g. Kanchipuram Pure Zari Silk Saree"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              {errors.productName && <p className="mt-1 text-xs text-rose-500">{errors.productName.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Product Code <span className="text-rose-500">*</span>
              </label>
              <input
                {...register('productCode')}
                type="text"
                placeholder="e.g. SILK-KAN-001"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              {errors.productCode && <p className="mt-1 text-xs text-rose-500">{errors.productCode.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                SKU (Stock Keeping Unit)
              </label>
              <input
                {...register('sku')}
                type="text"
                placeholder="Defaults to Product Code if empty"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  EAN-13 Barcode
                </label>
                <button
                  type="button"
                  onClick={handleRegenerateBarcode}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-medium flex items-center gap-1 hover:underline"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Generate New</span>
                </button>
              </div>
              <div className="relative">
                <input
                  {...register('barcode')}
                  type="text"
                  placeholder="8901234567890"
                  className="block w-full pl-3.5 pr-28 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
                />
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold tracking-normal font-sans">
                    AUTO GS1-13
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Textile & Garment Attributes */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-semibold border-b border-slate-100 pb-3">
            <Scissors className="w-4 h-4 text-emerald-700" />
            <span>Textile & garment attributes</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Category
              </label>
              <input
                {...register('category')}
                type="text"
                list="textile-cats"
                placeholder="Select or type..."
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              <datalist id="textile-cats">
                {TEXTILE_CATEGORIES.map(cat => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Sub Category
              </label>
              <input
                {...register('subCategory')}
                type="text"
                placeholder="e.g. Wedding wear / Formal"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Fabric Type
              </label>
              <input
                {...register('fabricType')}
                type="text"
                list="textile-fabrics"
                placeholder="e.g. Pure Silk / Cotton"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              <datalist id="textile-fabrics">
                {COMMON_FABRICS.map(f => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Color
              </label>
              <input
                {...register('color')}
                type="text"
                placeholder="e.g. Royal Blue / Maroon"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Size / Cut
              </label>
              <input
                {...register('size')}
                type="text"
                list="textile-sizes"
                placeholder="e.g. XL / Free Size / 2.5 Mtr"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              <datalist id="textile-sizes">
                {COMMON_SIZES.map(s => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Unit of Measure (UOM)
              </label>
              <select
                {...register('unit')}
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              >
                {TEXTILE_UNITS.map((u) => (
                  <option key={u.value} value={u.value}>{u.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* GST & Statutory Tax Configuration (PHASE 3 ENHANCEMENT) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>GST & Tax Configuration</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="taxInclusive"
                {...register('taxInclusive')}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <label htmlFor="taxInclusive" className="text-xs font-bold text-slate-800 cursor-pointer">
                Selling Price Includes Tax
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                HSN / SAC Code
              </label>
              <input
                {...register('hsnCode')}
                type="text"
                placeholder="e.g. 5208 (Cotton) / 6204 (Suits)"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              />
              <p className="text-[10px] text-slate-400 mt-1">4 or 6 digit HSN classification code</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Applicable GST Rate (%)
              </label>
              <select
                {...register('gstRate', { valueAsNumber: true })}
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
              >
                {GST_RATE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Tax Calculation Summary Badge */}
          {rate > 0 && sp > 0 && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-800">Tax Breakdown ({rate}% GST): </span>
                <span>Taxable Base: <strong>₹{previewTaxable.toFixed(2)}</strong></span>
                <span className="mx-2">•</span>
                <span>GST ({watchedTaxInclusive ? 'Included' : 'Added'}): <strong>₹{previewTax.toFixed(2)}</strong></span>
              </div>
              <div className="font-bold text-emerald-700 font-mono">
                Final Retail Customer Price: ₹{previewFinal.toFixed(2)}
              </div>
            </div>
          )}
        </div>

        {/* Pricing & Stock */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-semibold border-b border-slate-100 pb-3">
            <Tag className="w-4 h-4 text-emerald-700" />
            <span>Pricing & inventory stock</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Purchase Price (₹)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-semibold text-sm">
                  ₹
                </div>
                <input
                  {...register('purchasePrice', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="block w-full pl-8 pr-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors tabular-nums"
                />
              </div>
              {errors.purchasePrice && <p className="mt-1 text-xs text-rose-500">{errors.purchasePrice.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Selling Price (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-600 font-bold text-sm">
                  ₹
                </div>
                <input
                  {...register('sellingPrice', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="block w-full pl-8 pr-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors tabular-nums"
                />
              </div>
              {errors.sellingPrice && <p className="mt-1 text-xs text-rose-500">{errors.sellingPrice.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Current Stock Qty <span className="text-rose-500">*</span>
              </label>
              <input
                {...register('stockQuantity', { valueAsNumber: true })}
                type="number"
                step="0.01"
                min="0"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors tabular-nums"
              />
              {errors.stockQuantity && <p className="mt-1 text-xs text-rose-500">{errors.stockQuantity.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Low Stock Alert Threshold
              </label>
              <input
                {...register('minimumStockLevel', { valueAsNumber: true })}
                type="number"
                step="0.01"
                min="0"
                placeholder="5.00"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors tabular-nums"
              />
              <p className="text-[10px] text-slate-400 mt-1">Triggers low-stock warning badge</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Suggested Reorder Qty
              </label>
              <input
                {...register('reorderQuantity', { valueAsNumber: true })}
                type="number"
                step="0.01"
                min="0"
                placeholder="10.00"
                className="block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors tabular-nums"
              />
              <p className="text-[10px] text-slate-400 mt-1">Default qty suggested on inward purchases</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/products"
            className="px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors bg-white shadow-sm"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-700/20 active:scale-95 disabled:opacity-50 transition-all"
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Item...</span>
              </>
            ) : (
              <span>{isEditing ? 'Save Changes' : 'Register Product'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProductForm;
