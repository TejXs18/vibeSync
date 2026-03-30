import React, { useState, useContext } from 'react';
import { SocketContext } from '../context/SocketContext';

const SearchBar = ({ roomId }) => {
  const socket = useContext(SocketContext);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    try {
      // Uses live URL from Vercel settings or localhost
      const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
      const res = await fetch(`${BACKEND_URL}/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const playNow = (video) => {
    socket.emit('select_song', {
      roomId,
      songUrl: video.url,
      songTitle: video.title,
      thumbnail: video.thumbnail,
    });
    setResults([]);
    setQuery("");
  };

  const addToQueue = (video) => {
    socket.emit('add_to_queue', {
      roomId,
      video: {
        url: video.url,
        title: video.title,
        thumbnail: video.thumbnail
      }
    });
    setResults([]);
    setQuery("");
  };

  return (
    <div className="w-full bg-gray-800 p-4 md:p-6 rounded-xl shadow-xl border border-gray-700 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-black text-white tracking-tight">SEARCH MUSIC</h2>
        {isLoading && <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>}
      </div>

      <form onSubmit={handleSearch} className="relative group">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a Song..."
          className="w-full bg-gray-900 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-green-500 outline-none border border-gray-700 transition-all pr-12"
        />
        <button 
          type="submit" 
          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-green-500 transition-colors"
        >
          🔍
        </button>
      </form>

      <div className="mt-4 space-y-2 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
        {results.map((video) => (
          <div
            key={video.videoId}
            className="flex items-center gap-3 bg-gray-900/40 p-2 rounded-lg border border-gray-700/50 hover:border-gray-600 transition-all group"
          >
            <img 
              src={video.thumbnail} 
              className="w-16 h-10 object-cover rounded shadow-sm" 
              alt="thumb" 
            />
            
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-200 truncate leading-tight">
                {video.title}
              </p>
              <div className="flex gap-2 mt-2">
                {/* PLAY NOW BUTTON */}
                <button
                  type="button"
                  onClick={() => playNow(video)}
                  className="text-[10px] bg-green-600 hover:bg-green-500 text-white font-bold px-2 py-1 rounded transition-colors"
                >
                  PLAY NOW
                </button>
                
                {/* QUEUE BUTTON */}
                <button
                  type="button"
                  onClick={() => addToQueue(video)}
                  className="text-[10px] bg-gray-700 hover:bg-gray-600 text-gray-200 font-bold px-2 py-1 rounded transition-colors"
                >
                  + QUEUE
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SearchBar;