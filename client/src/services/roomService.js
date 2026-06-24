import api from './api';

export const createRoom = (data) => api.post('/rooms', data);
export const getRoom    = (roomCode) => api.get(`/rooms/${roomCode}`);
