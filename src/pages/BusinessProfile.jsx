import React, { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Building2, Store, MapPin, Phone, Mail, Globe, ShieldCheck, 
  FileText, Printer, Save, Loader2, Sparkles, CheckCircle2, DollarSign,
  Receipt, Barcode as BarcodeIcon, Percent, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import JsBarcode from 'jsbarcode';
import { getBusinessProfile, updateBusinessProfile } from '../services/businessService';

export const INDIAN_STATES = [
  { code: '01', name: 'Jammu and Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman and Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
  { code: '97', name: 'Other Territory' }
];

const profileSchema = z.object({
  businessName: z.string().min(2, 'Business name must be at least 2 characters'),
  tagline: z.string().optional().nullable(),
  address: z.string().min(5, 'Address is required for valid invoicing'),
  phone: z.string().min(5, 'Contact number is required'),
  email: z.string().email('Please enter a valid email address').optional().or(z.literal('')),
  gstin: z.string().optional().nullable(),
  isGstEnabled: z.boolean().default(false),
  gstRegistrationType: z.enum(['REGULAR', 'COMPOSITION', 'UNREGISTERED']).default('UNREGISTERED'),
  state: z.string().default('Karnataka'),
  stateCode: z.string().default('29'),
  gstInvoicePrefix: z.string().default('GST'),
  defaultTaxRate: z.number().min(0).default(0),
  website: z.string().optional().nullable(),
  currency: z.string().default('₹'),
  termsAndConditions: z.string().optional().nullable(),
  footerMessage: z.string().optional().nullable(),
});

const PreviewBarcode = ({ value }) => {
  const svgRef = useRef(null);
  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value.toString().trim(), {
          format: "CODE128",
          lineColor: "#0f172a",
          width: 1.6,
          height: 34,
          displayValue: false,
          margin: 0,
          background: "transparent"
        });
      } catch (err) {
        console.error("Preview barcode error:", err);
      }
    }
  }, [value]);
  return <svg ref={svgRef} className="mx-auto block max-w-full" />;
};

const BusinessProfile = () => {
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      businessName: '',
      tagline: '',
      address: '',
      phone: '',
      email: '',
      gstin: '',
      isGstEnabled: false,
      gstRegistrationType: 'UNREGISTERED',
      state: 'Karnataka',
      stateCode: '29',
      gstInvoicePrefix: 'GST',
      defaultTaxRate: 0,
      website: '',
      currency: '₹',
      termsAndConditions: '',
      footerMessage: '',
    }
  });

  const isGstEnabled = watch('isGstEnabled');
  const watchedGstin = watch('gstin');
  const watchedState = watch('state');

  // Query profile
  const { data, isLoading, isError } = useQuery({
    queryKey: ['business-profile'],
    queryFn: getBusinessProfile,
  });

  useEffect(() => {
    if (data?.data) {
      const p = data.data;
      reset({
        ...p,
        isGstEnabled: Boolean(p.isGstEnabled),
        defaultTaxRate: parseFloat(p.defaultTaxRate || 0)
      });
    }
  }, [data, reset]);

  // Auto-detect state code from GSTIN
  useEffect(() => {
    if (watchedGstin && watchedGstin.length >= 2) {
      const prefix = watchedGstin.slice(0, 2);
      const match = INDIAN_STATES.find(s => s.code === prefix);
      if (match) {
        setValue('stateCode', match.code);
        setValue('state', match.name);
      }
    }
  }, [watchedGstin, setValue]);

  // Update state code when state dropdown changes
  const handleStateChange = (e) => {
    const selectedStateName = e.target.value;
    setValue('state', selectedStateName);
    const match = INDIAN_STATES.find(s => s.name === selectedStateName);
    if (match) {
      setValue('stateCode', match.code);
    }
  };

  // Mutation
  const mutation = useMutation({
    mutationFn: updateBusinessProfile,
    onSuccess: (responseData) => {
      queryClient.invalidateQueries({ queryKey: ['business-profile'] });
      toast.success('Business and GST Profile updated successfully!');
      reset(responseData.data);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update settings');
    }
  });

  const onSubmit = (formData) => {
    mutation.mutate(formData);
  };

  const watchedValues = watch();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4 bg-rose-50 text-rose-700 rounded-xl text-sm font-medium">
        Failed to load business profile. Please reload.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Store className="w-7 h-7 text-brand-600" />
            <span>Business Profile & Settings</span>
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Configure your registered business details, Indian GST settings, and invoice branding.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Container (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Card 1: Business Identity */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base border-b border-slate-100 pb-3">
                <Store className="w-5 h-5 text-brand-600" />
                <span>Store Identity & Legal Entity</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Business / Store Name *
                  </label>
                  <input
                    {...register('businessName')}
                    type="text"
                    placeholder="Enter store name"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors"
                  />
                  {errors.businessName && <p className="mt-1 text-xs text-rose-500">{errors.businessName.message}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Store Subtitle / Tagline
                  </label>
                  <input
                    {...register('tagline')}
                    type="text"
                    placeholder="e.g. Exclusive Fabrics & Designer Silks"
                    className="block w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Address *
                  </label>
                  <textarea
                    rows="2"
                    {...register('address')}
                    placeholder="Full business address for invoicing"
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                  {errors.address && <p className="mt-1 text-xs text-rose-500">{errors.address.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Phone / Support Contact *
                  </label>
                  <input
                    {...register('phone')}
                    type="text"
                    placeholder="+91 9876543210"
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                  {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    {...register('email')}
                    type="email"
                    placeholder="contact@store.com"
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
              </div>
            </div>

            {/* Card 2: GST & Tax Configuration (PHASE 3 ENHANCEMENT) */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>GST & Tax Compliance</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isGstEnabled"
                    {...register('isGstEnabled')}
                    className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
                  />
                  <label htmlFor="isGstEnabled" className="text-xs font-bold text-slate-800 cursor-pointer">
                    Enable GST Billing
                  </label>
                </div>
              </div>

              {isGstEnabled && (
                <div className="p-3 bg-brand-50/70 border border-brand-200 rounded-2xl text-xs text-brand-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-600 mt-0.5 shrink-0" />
                  <span>
                    GST Billing is active. Statutory Tax Invoices with CGST/SGST/IGST breakdown and HSN codes will be generated.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    GST Registration Type
                  </label>
                  <select
                    {...register('gstRegistrationType')}
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  >
                    <option value="UNREGISTERED">Unregistered / Non-GST (Normal Billing)</option>
                    <option value="REGULAR">Regular Taxable Dealer (Tax Invoices)</option>
                    <option value="COMPOSITION">Composition Dealer (Bill of Supply)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    GSTIN (15-digit GST Number)
                  </label>
                  <input
                    {...register('gstin')}
                    type="text"
                    maxLength={15}
                    placeholder="e.g. 29AABCU9603R1ZM"
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono uppercase font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                  {errors.gstin && <p className="mt-1 text-xs text-rose-500">{errors.gstin.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Home State (Seller State)
                  </label>
                  <select
                    value={watchedState}
                    onChange={handleStateChange}
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.name}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    GST State Code
                  </label>
                  <input
                    {...register('stateCode')}
                    readOnly
                    type="text"
                    className="block w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-bold text-slate-700 text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    GST Invoice Prefix
                  </label>
                  <input
                    {...register('gstInvoicePrefix')}
                    type="text"
                    placeholder="e.g. GST"
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Default GST Rate (%)
                  </label>
                  <select
                    {...register('defaultTaxRate', { valueAsNumber: true })}
                    className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5% (Garments / Fabrics &lt; ₹1,000)</option>
                    <option value={12}>12% (Garments / Fabrics &gt; ₹1,000)</option>
                    <option value={18}>18% (Standard Goods / Services)</option>
                    <option value={28}>28% (Luxury items)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Card 3: Terms & Footer Notes */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base border-b border-slate-100 pb-3">
                <FileText className="w-5 h-5 text-brand-600" />
                <span>Invoice Disclaimers & Statutory Footer</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Terms & Conditions
                </label>
                <textarea
                  rows="2"
                  {...register('termsAndConditions')}
                  placeholder="e.g. Goods once sold cannot be returned. All disputes subject to local jurisdiction."
                  className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Footer Message
                </label>
                <input
                  type="text"
                  {...register('footerMessage')}
                  placeholder="e.g. Thank you for shopping with us! Visit again."
                  className="block w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-bold shadow-md shadow-brand-600/20 active:scale-95 disabled:opacity-50 transition-all"
              >
                <Save className="w-4 h-4" />
                {mutation.isPending ? 'Saving Settings...' : 'Save Business Settings'}
              </button>
            </div>
          </form>
        </div>

        {/* Live Preview Column (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-brand-900 text-white p-5 rounded-3xl shadow-xl space-y-4 border border-brand-700">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-200">Invoice Header Preview</span>
              {isGstEnabled ? (
                <span className="text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  GST Enabled
                </span>
              ) : (
                <span className="text-[10px] font-extrabold bg-white/10 text-brand-100 px-2 py-0.5 rounded-full">
                  Non-GST
                </span>
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-white">{watchedValues.businessName || 'Business Name'}</h3>
              <p className="text-xs text-brand-200 italic mt-0.5">{watchedValues.tagline || 'Store Tagline'}</p>
              <p className="text-xs text-slate-200 mt-2">{watchedValues.address || 'Business Address'}</p>
              <p className="text-xs text-brand-200 mt-1">Phone: {watchedValues.phone || '9999999999'}</p>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              {watchedValues.gstin && (
                <p>
                  <span className="text-brand-200 font-bold">GSTIN: </span>
                  <span className="font-mono text-emerald-300 font-bold">{watchedValues.gstin}</span>
                </p>
              )}
              <p>
                <span className="text-brand-200 font-bold">State: </span>
                <span className="text-white">{watchedValues.state} ({watchedValues.stateCode})</span>
              </p>
              <p>
                <span className="text-brand-200 font-bold">GST Invoice Prefix: </span>
                <span className="font-mono text-gold-200 font-bold">{watchedValues.gstInvoicePrefix}-261130-0001</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusinessProfile;
