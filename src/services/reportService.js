import api from './api';

export const getDailySalesReport = async ({ date = '', startDate = '', endDate = '' } = {}) => {
  let url = `/reports/daily-sales?`;
  if (date) url += `date=${date}&`;
  if (startDate) url += `startDate=${startDate}&`;
  if (endDate) url += `endDate=${endDate}&`;
  const response = await api.get(url);
  return response.data;
};
