import api from './api';

export const getCustomerOutstandingReport = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, v);
  });
  const response = await api.get(`/reports/outstanding/customers?${params.toString()}`);
  return response.data;
};

export const getSupplierOutstandingReport = async (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) params.set(k, v);
  });
  const response = await api.get(`/reports/outstanding/suppliers?${params.toString()}`);
  return response.data;
};
