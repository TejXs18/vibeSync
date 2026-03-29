import React, { useState, useEffect, useContext, useRef } from 'react';
import { SocketContext } from '../context/SocketContext';

const ChatBox = ({ roomId, username }) => {
  const socket = useContext(SocketContext);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  // Fetch history and listen for new messages
  useEffect(() => {
    if (!socket) return;

    // Get message history when joining
    socket.emit('get_chat_history', roomId, (history) => {
      setMessages(history);
    });

    // Listen for incoming messages
    socket.on('receive_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => socket.off('receive_message');
  }, [socket, roomId]);

  // Auto-scroll to the bottom when a new message arrives
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    socket.emit('send_message', { roomId, username, text: input });
    setInput('');
  };

  const formatTime = (ts) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="w-full h-96 bg-gray-800 rounded-xl border border-gray-700 shadow-xl flex flex-col mt-8">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 bg-gray-800/80 rounded-t-xl flex justify-between items-center">
        <h3 className="font-bold text-white flex items-center gap-2">
          <span className="text-green-500">💬</span> Live Chat
        </h3>
        <span className="text-xs text-gray-400 font-mono">As: {username}</span>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {messages.length === 0 ? (
          <p className="text-gray-500 text-center text-sm italic mt-10">No messages yet. Say hi!</p>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="text-sm">
              <div className="flex items-baseline gap-2">
                <span className={`font-bold ${msg.username === username ? 'text-green-400' : 'text-blue-400'}`}>
                  {msg.username}
                </span>
                <span className="text-[10px] text-gray-500">{formatTime(msg.time)}</span>
              </div>
              <p className="text-gray-300 break-words bg-gray-900/50 inline-block px-3 py-2 rounded-lg mt-1 border border-gray-700/50">
                {msg.text}
              </p>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={sendMessage} className="p-3 bg-gray-900 rounded-b-xl flex gap-2 border-t border-gray-700">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 bg-gray-800 text-white text-sm px-3 py-2 rounded-lg outline-none focus:ring-1 focus:ring-green-500 border border-gray-700"
          maxLength={150}
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          SEND
        </button>
      </form>
    </div>
  );
};

export default ChatBox;