// client/src/context/SocketContext.jsx
import React, { useMemo } from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from './socket';

export const SocketProvider = ({ children }) => {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
  
  // Memoize the socket so it doesn't reconnect on every render
  const socket = useMemo(() => io(BACKEND_URL), [BACKEND_URL]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
