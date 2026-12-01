import api from './api';

export const getCurrentStockReport = async ({ category = '', search = '', page = 1, limit = 20 } = {}) => {
  let url = `/reports/inventory/current-stock?page=${page}&limit=${limit}`;
  if (category) url += `&category=${encodeURIComponent(category)}`;
  if (search) url += `&search=${encodeURIComponent(search)}`;
  const response = await api.get(url);
  return response.data;
};

export const getStockValuationReport = async () => {
  const response = await api.get('/reports/inventory/valuation');
  return response.data;
};

export const getLowStockReport = async ({ page = 1, limit = 20 } = {}) => {
  const response = await api.get(`/reports/inventory/low-stock?page=${page}&limit=${limit}`);
  return response.data;
};

export const getProductProfitabilityReport = async ({ startDate = '', endDate = '', page = 1, limit = 20 } = {}) => {
  let url = `/reports/inventory/profitability?page=${page}&limit=${limit}`;
  if (startDate) url += `&startDate=${startDate}`;
  if (endDate) url += `&endDate=${endDate}`;
  const response = await api.get(url);
  return response.data;
};
