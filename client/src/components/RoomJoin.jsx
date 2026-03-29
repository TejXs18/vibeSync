// client/src/components/RoomJoin.jsx
import React, { useState, useContext } from 'react';
import { SocketContext } from '../context/SocketContext';

const RoomJoin = ({ onJoin }) => {
  const socket = useContext(SocketContext);
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomId && username) {
      // Emit the join event to the server
      socket.emit('join_room', roomId);
      // Notify the parent component (App.jsx) that we are in
      onJoin(roomId, username);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
      <form onSubmit={handleJoin} className="bg-gray-800 p-8 rounded-lg shadow-xl w-80">
        <h2 className="text-2xl font-bold mb-6 text-center text-green-500">Music Collab</h2>
        
        <div className="mb-4">
          <label className="block text-sm mb-2">Username</label>
          <input
            type="text"
            className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-green-500"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm mb-2">Room ID</label>
          <input
            type="text"
            className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-green-500"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded transition"
        >
          Join Room
        </button>
      </form>
    </div>
  );
};

export default RoomJoin;