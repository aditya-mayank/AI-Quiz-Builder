import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL 
  ? import.meta.env.VITE_API_URL.replace('/api', '') 
  : 'http://localhost:5000';

let socketInstance = null;

export const useSocket = () => {
  const socketRef = useRef(null);

  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: false, // Let components connect explicitly
    });
  }
  socketRef.current = socketInstance;

  // We don't automatically connect or disconnect on unmount here
  // because we might navigate between Lobby and LiveQuiz routes
  // and we want the socket to persist. The individual components 
  // can call socket.connect() and socket.disconnect().

  return socketRef.current;
};
