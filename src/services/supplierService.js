import api from './api';

export const getSuppliers = async ({ page = 1, limit = 10, search = '', status = '', outstandingOnly = false } = {}) => {
  const params = new URLSearchParams({ page, limit, search, status, outstandingOnly });
  const response = await api.get(`/suppliers?${params.toString()}`);
  return response.data;
};

export const searchSuppliers = async (query = '') => {
  const response = await api.get(`/suppliers/search?query=${encodeURIComponent(query)}`);
  return response.data;
};

export const getSupplier = async (id) => {
  const response = await api.get(`/suppliers/${id}`);
  return response.data;
};

export const createSupplier = async (data) => {
  const response = await api.post('/suppliers', data);
  return response.data;
};

export const updateSupplier = async (id, data) => {
  const response = await api.put(`/suppliers/${id}`, data);
  return response.data;
};

export const deleteSupplier = async (id) => {
  const response = await api.delete(`/suppliers/${id}`);
  return response.data;
};

export const adjustSupplierOpeningBalance = async (id, data) => {
  const response = await api.post(`/suppliers/${id}/opening-balance`, data);
  return response.data;
};

export const getSupplierLedger = async (id, { startDate = '', endDate = '' } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const response = await api.get(`/suppliers/${id}/ledger?${params.toString()}`);
  return response.data;
};

export const getSupplierStatement = async (id, { startDate = '', endDate = '' } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const response = await api.get(`/suppliers/${id}/statement?${params.toString()}`);
  return response.data;
};

export const recordSupplierPayment = async (data) => {
  const response = await api.post('/suppliers/payments', data);
  return response.data;
};

export const getSupplierPayments = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, v);
  });
  const response = await api.get(`/suppliers/payments?${params.toString()}`);
  return response.data;
};

export const reverseSupplierPayment = async (paymentId, reason) => {
  const response = await api.post(`/suppliers/payments/${paymentId}/reverse`, { reason });
  return response.data;
};
