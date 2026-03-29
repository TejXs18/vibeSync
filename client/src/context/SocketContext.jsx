// client/src/context/SocketContext.jsx
import React, { createContext, useMemo } from 'react';
import { io } from 'socket.io-client';

export const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
  
  // Memoize the socket so it doesn't reconnect on every render
  const socket = useMemo(() => io(BACKEND_URL), []);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};