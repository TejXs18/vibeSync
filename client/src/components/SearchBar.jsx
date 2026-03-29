import React, { useState, useContext } from 'react';
import { SocketContext } from '../context/SocketContext';
import ShareButton from './ShareButton';

const SearchBar = ({ roomId }) => {
  const socket = useContext(SocketContext);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
      
      const res = await fetch(`${BACKEND_URL}/api/search?q=${query}`);
      
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSong = (video) => {
    if (!socket) return;
    socket.emit('select_song', {
      roomId,
      songUrl: video.url,
      songTitle: video.title,
      thumbnail: video.thumbnail
    });
    setResults([]);
    setQuery('');
  };

  const handleAddToQueue = (video) => {
    if (!socket) return;
    socket.emit('add_to_queue', { roomId, video });
    setResults([]);
    setQuery('');
  };

  return (
    <div className="w-full bg-gray-800 p-6 rounded-xl shadow-xl border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-black text-white">Search Music</h2>
        <ShareButton roomId={roomId} />
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for a song..."
          className="flex-1 bg-gray-900 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 border border-gray-700"
        />
        <button 
          type="submit"
          disabled={loading}
          className="bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-lg font-bold transition active:scale-95 disabled:opacity-50"
        >
          {loading ? '...' : 'SEARCH'}
        </button>
      </form>

      {/* SEARCH RESULTS DROPDOWN */}
      {results.length > 0 && (
        <div className="mt-4 space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-2">
          {results.map((video, idx) => (
            <div key={idx} className="flex items-center gap-4 p-3 bg-gray-700/50 hover:bg-gray-600 rounded-lg transition-colors border border-transparent hover:border-gray-500 group">
              <img src={video.thumbnail} alt="thumbnail" className="w-16 h-12 object-cover rounded shadow-sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white truncate">{video.title}</p>
                <p className="text-xs text-gray-400">{video.duration}</p>
              </div>
              
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => handleSelectSong(video)}
                  className="p-2 bg-green-600 hover:bg-green-500 rounded text-xs font-bold text-white shadow"
                >
                  ▶ PLAY
                </button>
                <button 
                  onClick={() => handleAddToQueue(video)}
                  className="p-2 bg-gray-600 hover:bg-gray-500 rounded text-xs font-bold text-white shadow"
                >
                  + QUEUE
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchBar;