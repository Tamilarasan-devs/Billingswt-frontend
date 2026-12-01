import api from './api';

export const getPurchases = async (page = 1, limit = 10, search = '', startDate = '', endDate = '') => {
  let url = `/purchases?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`;
  if (startDate) url += `&startDate=${startDate}`;
  if (endDate) url += `&endDate=${endDate}`;
  const response = await api.get(url);
  return response.data;
};

export const getPurchase = async (id) => {
  const response = await api.get(`/purchases/${id}`);
  return response.data;
};

export const createPurchase = async (data) => {
  const response = await api.post('/purchases', data);
  return response.data;
};

export const cancelPurchase = async (id, reason = '') => {
  const response = await api.post(`/purchases/${id}/cancel`, { reason });
  return response.data;
};
