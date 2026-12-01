import api from './api';

export const getGstTaxSummary = async ({ startDate = '', endDate = '' } = {}) => {
  let url = `/reports/gst/tax-summary?`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};

export const getGstRateWiseSummary = async ({ startDate = '', endDate = '' } = {}) => {
  let url = `/reports/gst/rate-wise?`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};

export const getHsnWiseSummary = async ({ startDate = '', endDate = '' } = {}) => {
  let url = `/reports/gst/hsn-summary?`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};

export const getGstInvoiceWiseDetails = async ({ startDate = '', endDate = '', page = 1, limit = 20 } = {}) => {
  let url = `/reports/gst/invoice-wise?page=${page}&limit=${limit}&`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};

export const getCreditNotesReport = async ({ startDate = '', endDate = '', page = 1, limit = 20 } = {}) => {
  let url = `/reports/gst/credit-notes?page=${page}&limit=${limit}&`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};
