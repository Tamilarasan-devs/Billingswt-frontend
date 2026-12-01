import api from './api';

export const getCustomers = async (page = 1, limit = 10, search = '', outstandingOnly = false, creditStatus = '') => {
  const params = new URLSearchParams({
    page,
    limit,
    search,
    outstandingOnly,
    creditStatus
  });
  const response = await api.get(`/customers?${params.toString()}`);
  return response.data;
};

export const searchCustomers = async (query = '') => {
  const response = await api.get(`/customers/search?query=${encodeURIComponent(query)}`);
  return response.data;
};

export const getCustomer = async (id) => {
  const response = await api.get(`/customers/${id}`);
  return response.data;
};

export const createCustomer = async (data) => {
  const response = await api.post('/customers', data);
  return response.data;
};

export const updateCustomer = async (id, data) => {
  const response = await api.put(`/customers/${id}`, data);
  return response.data;
};

export const deleteCustomer = async (id) => {
  const response = await api.delete(`/customers/${id}`);
  return response.data;
};

export const adjustCustomerOpeningBalance = async (id, data) => {
  const response = await api.post(`/customers/${id}/opening-balance`, data);
  return response.data;
};

export const getCustomerLedger = async (id, { startDate = '', endDate = '' } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const response = await api.get(`/customers/${id}/ledger?${params.toString()}`);
  return response.data;
};

export const getCustomerStatement = async (id, { startDate = '', endDate = '' } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const response = await api.get(`/customers/${id}/statement?${params.toString()}`);
  return response.data;
};

export const recordCustomerPayment = async (data) => {
  const response = await api.post('/customers/payments', data);
  return response.data;
};

export const getCustomerPayments = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, v);
  });
  const response = await api.get(`/customers/payments?${params.toString()}`);
  return response.data;
};

export const allocateCustomerAdvance = async (paymentId, allocations) => {
  const response = await api.post(`/customers/payments/${paymentId}/allocate`, { allocations });
  return response.data;
};

export const reverseCustomerPayment = async (paymentId, reason) => {
  const response = await api.post(`/customers/payments/${paymentId}/reverse`, { reason });
  return response.data;
};
