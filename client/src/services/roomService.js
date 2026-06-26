import api from './api';

export const createRoom         = (data) => api.post('/rooms', data);
export const getPublicRooms     = (params) => api.get('/rooms/public', { params });
export const getRoom            = (roomCode) => api.get(`/rooms/${roomCode}`);
export const registerForRoom    = (roomCode) => api.post(`/rooms/${roomCode}/register`);
export const unregisterFromRoom = (roomCode) => api.post(`/rooms/${roomCode}/unregister`);
