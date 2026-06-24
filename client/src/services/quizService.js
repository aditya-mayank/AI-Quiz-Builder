import api from './api';

export const generateQuiz = (data) => api.post('/quizzes/generate', data);
export const getQuiz      = (id)   => api.get(`/quizzes/${id}`);
export const getAllQuizzes = ()     => api.get('/quizzes');
