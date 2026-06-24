import api from './api';

export const getUserAnalytics  = () => api.get('/analytics/user');
export const getUserHistory    = () => api.get('/analytics/history');
export const getAttemptReview  = (id) => api.get(`/analytics/attempts/${id}`);
