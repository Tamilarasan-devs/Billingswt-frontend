import api from './api';

export const adjustStock = async (data) => {
  const response = await api.post('/stock/adjust', data);
  return response.data;
};

export const getStockMovements = async ({ productId = '', movementType = '', page = 1, limit = 20, startDate = '', endDate = '' } = {}) => {
  let url = `/stock/movements?page=${page}&limit=${limit}`;
  if (productId) url += `&productId=${productId}`;
  if (movementType) url += `&movementType=${movementType}`;
  if (startDate) url += `&startDate=${startDate}`;
  if (endDate) url += `&endDate=${endDate}`;
  const response = await api.get(url);
  return response.data;
};

export const getStockSummary = async () => {
  const response = await api.get('/stock/summary');
  return response.data;
};

export const getStockAdjustments = async ({ productId = '', adjustmentType = '', page = 1, limit = 20, startDate = '', endDate = '' } = {}) => {
  let url = `/stock/adjustments?page=${page}&limit=${limit}`;
  if (productId) url += `&productId=${productId}`;
  if (adjustmentType) url += `&adjustmentType=${adjustmentType}`;
  if (startDate) url += `&startDate=${startDate}`;
  if (endDate) url += `&endDate=${endDate}`;
  const response = await api.get(url);
  return response.data;
};

export const getInventoryAlerts = async ({ page = 1, limit = 20, includeDismissed = false } = {}) => {
  const response = await api.get(`/stock/alerts?page=${page}&limit=${limit}&includeDismissed=${includeDismissed}`);
  return response.data;
};

export const dismissAlert = async (id) => {
  const response = await api.post(`/stock/alerts/${id}/dismiss`);
  return response.data;
};
