import React, { useState, useContext, useEffect } from 'react';
import { SocketContext } from './context/socket';
import SearchBar from './components/SearchBar';
import SyncAudioPlayer from './components/SyncAudioPlayer';
import ChatBox from './components/ChatBox';
import ShareButton from './components/ShareButton';

const App = () => {
  const socket = useContext(SocketContext);
  const urlParams = new URLSearchParams(window.location.search);
  const [roomId, setRoomId] = useState(urlParams.get('room') || '');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(''); 
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [currentSong, setCurrentSong] = useState(null);
  const [liveRooms, setLiveRooms] = useState([]);
  const [listenerCount, setListenerCount] = useState(1);

  // --- LOBBY LOGIC ---
  useEffect(() => {
    if (joined) return;
    const fetchRooms = async () => {
      try {
        const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
        const res = await fetch(`${BACKEND_URL}/api/rooms`);
        const data = await res.json();
        setLiveRooms(data);
      } catch (err) { console.error("Lobby Fetch Error", err); }
    };
    fetchRooms();
    const interval = setInterval(fetchRooms, 4000);
    return () => clearInterval(interval);
  }, [joined]);

  const handleJoin = (e) => {
    if (e) e.preventDefault();
    if (!roomId.trim() || !socket) return;
    if (!username.trim()) {
      setError("Please enter a username to join.");
      return;
    }
    setIsJoining(true);
    setError('');
    socket.emit('join_room', { roomId: roomId.trim(), password }, (res) => {
      setIsJoining(false);
      if (res.success) {
        setJoined(true);
        window.history.replaceState(null, '', `/?room=${encodeURIComponent(roomId.trim())}`);
      } else { setError(res.error); }
    });
  };

  const handleQuickJoin = (room) => {
    setRoomId(room.id);
    if (!username.trim()) {
      document.getElementById('username-field')?.focus();
      setError("Please enter a username before joining room " + room.id);
      return;
    }
    if (!room.isPrivate) {
      setIsJoining(true);
      setError('');
      socket.emit('join_room', { roomId: room.id, password: '' }, (res) => {
        setIsJoining(false);
        if (res.success) { 
          setJoined(true); 
          window.history.replaceState(null, '', `/?room=${encodeURIComponent(room.id)}`); 
        } else {
          setError(res.error);
        }
      });
    } else {
      document.getElementById('pass-field')?.focus();
      setError("Enter password for room: " + room.id);
    }
  };

  const handleLeaveRoom = () => {
    if (socket && roomId) {
      socket.emit('leave_room', roomId);
    }
    setJoined(false);
    setCurrentSong(null);
    window.history.replaceState(null, '', '/');
  };

  // --- ROOM LISTENERS ---
  useEffect(() => {
    if (!socket) return; 
    
    socket.on('receive_song', (song) => {
      setCurrentSong(song);
    });

    socket.on('user_count_updated', (count) => {
      setListenerCount(count);
    });
    
    return () => {
      socket.off('receive_song');
      socket.off('user_count_updated');
    };
  }, [socket]); 

  if (!joined) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-3 sm:p-6 font-sans text-white">
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-8 my-auto">
          <form onSubmit={handleJoin} className="bg-gray-800 p-5 sm:p-8 rounded-2xl border border-gray-700 shadow-2xl">
            <h1 className="text-3xl sm:text-4xl font-black mb-1.5 sm:mb-2 tracking-tight">Vibe<span className="text-green-500">Sync</span></h1>
            <p className="text-gray-400 mb-5 text-xs sm:text-sm">Real-time collaborative music listening for everyone.</p>
            {error && <p className="text-red-400 bg-red-900/20 p-3 rounded mb-4 text-xs sm:text-sm font-bold border border-red-800/40">{error}</p>}
            <div className="space-y-3.5 sm:space-y-4">
              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-gray-400 uppercase mb-1">Room ID</label>
                <input 
                  type="text" 
                  value={roomId} 
                  onChange={e => setRoomId(e.target.value)} 
                  placeholder="e.g. chill-lounge" 
                  required
                  className="w-full bg-gray-900 p-2.5 sm:p-3 text-sm rounded-lg border border-gray-700 outline-none focus:border-green-500 transition-colors" 
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-gray-400 uppercase mb-1">Your Name</label>
                <input 
                  id="username-field"
                  type="text" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value)} 
                  required 
                  placeholder="e.g. DJ Beats" 
                  className="w-full bg-gray-900 text-white px-3.5 py-2.5 sm:py-3 text-sm rounded-lg focus:ring-2 focus:ring-green-500 outline-none border border-gray-700 transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold text-gray-400 uppercase mb-1">Room Password (Optional)</label>
                <input 
                  id="pass-field" 
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  placeholder="Leave empty for public room" 
                  className="w-full bg-gray-900 p-2.5 sm:p-3 text-sm rounded-lg border border-gray-700 outline-none focus:border-green-500 transition-colors" 
                />
              </div>
            </div>
            <button 
              type="submit" 
              disabled={isJoining} 
              className="w-full bg-green-600 hover:bg-green-500 mt-5 sm:mt-6 py-3.5 sm:py-4 rounded-xl font-bold text-sm sm:text-base transition-all active:scale-95 shadow-lg shadow-green-900/30 disabled:opacity-50"
            >
              {isJoining ? 'JOINING ROOM...' : 'ENTER ROOM'}
            </button>
          </form>

          <div className="bg-gray-800/40 p-5 sm:p-8 rounded-2xl border border-gray-700/50 flex flex-col min-h-[300px]">
            <h2 className="text-lg sm:text-xl font-bold mb-3 sm:mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span> LIVE LOBBY
            </h2>
            <div className="space-y-2.5 sm:space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-1 max-h-[360px] sm:max-h-none">
              {liveRooms.map(r => (
                <div 
                  key={r.id} 
                  onClick={() => handleQuickJoin(r)} 
                  className="p-3.5 sm:p-4 bg-gray-900 rounded-lg border border-gray-700 hover:border-green-500 cursor-pointer flex justify-between items-center transition-all group"
                >
                  <div>
                    <p className="font-bold text-sm sm:text-base text-white group-hover:text-green-400 transition-colors">{r.id}</p>
                    <p className="text-[11px] sm:text-xs text-gray-400">{r.userCount} {r.userCount === 1 ? 'listener' : 'listeners'}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded ${r.isPrivate ? 'bg-red-900/40 text-red-400 border border-red-700/50' : 'bg-green-900/40 text-green-400 border border-green-700/50'}`}>
                    {r.isPrivate ? 'PRIVATE' : 'PUBLIC'}
                  </span>
                </div>
              ))}
              {liveRooms.length === 0 && (
                <div className="text-gray-500 text-center py-10 italic text-xs sm:text-sm">
                  No active public rooms right now. Create one above!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-3 sm:p-6 md:p-8 font-sans">
      {/* Top Header */}
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-6 sm:mb-8 bg-gray-800/60 p-3.5 sm:p-4 rounded-xl border border-gray-700/80 backdrop-blur-md">
        <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-3">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">Vibe<span className="text-green-500">Sync</span></h1>
          <ShareButton roomId={roomId} />
        </div>
        
        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-700/50">
          <div className="text-left sm:text-right">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-[10px] sm:text-xs text-gray-400 font-bold uppercase">Room:</span>
              <span className="font-mono text-green-400 text-xs sm:text-sm font-bold">{roomId}</span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-gray-400 font-medium">{listenerCount} listening live</p>
          </div>

          <button
            type="button"
            onClick={handleLeaveRoom}
            className="bg-gray-700 hover:bg-red-600/80 hover:text-white text-gray-300 px-3 py-1.5 rounded-lg font-bold text-xs transition-colors border border-gray-600 active:scale-95"
            title="Leave room and return to lobby"
          >
            LEAVE ROOM
          </button>
        </div>
      </div>

      {/* Main Grid Layout - Order 1 Player on Mobile, Order 2 Search & Chat */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        
        {/* PLAYER COLUMN (Displays TOP on Mobile, RIGHT on Desktop) */}
        <div className="order-1 lg:order-2 lg:col-span-2">
          {currentSong ? (
            <div className="bg-gray-800 p-3.5 sm:p-4 rounded-xl mb-4 border border-gray-700 flex items-center gap-3 sm:gap-4 shadow-lg animate-fadeIn">
              <img src={currentSong.thumbnail} className="w-16 h-12 sm:w-20 sm:h-14 object-cover rounded shadow-md border border-gray-700 flex-shrink-0" alt="Track thumbnail" />
              <div className="flex-1 min-w-0">
                <p className="text-[9px] sm:text-[10px] text-green-400 font-extrabold tracking-widest uppercase flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-ping"></span>
                  Now Syncing
                </p>
                <p className="font-bold truncate text-sm sm:text-lg text-white">{currentSong.songTitle}</p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-800/50 p-6 sm:p-8 rounded-xl mb-4 border border-gray-700/80 text-center italic text-gray-400 text-xs sm:text-sm font-medium">
              🎵 Search for a track below to start listening together!
            </div>
          )}
          
          <SyncAudioPlayer roomId={roomId} currentSong={currentSong} />
        </div>

        {/* SEARCH & CHAT COLUMN (Displays BELOW Player on Mobile, LEFT on Desktop) */}
        <div className="order-2 lg:order-1 lg:col-span-1 flex flex-col gap-6">
          <SearchBar roomId={roomId} />
          <ChatBox roomId={roomId} username={username || "Guest"} /> 
        </div>

      </div>
    </div>
  );
};

export default App;
