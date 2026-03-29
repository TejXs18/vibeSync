import React, { useState, useContext, useEffect } from 'react';
import { SocketContext } from './context/SocketContext';
import SearchBar from './components/SearchBar';
import SyncAudioPlayer from './components/SyncAudioPlayer';
import ChatBox from './components/ChatBox';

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
    const interval = setInterval(fetchRooms, 5000);
    return () => clearInterval(interval);
  }, [joined]);

  const handleJoin = (e) => {
    if (e) e.preventDefault();
    if (!roomId.trim() || !socket) return;
    setIsJoining(true);
    socket.emit('join_room', { roomId, password }, (res) => {
      setIsJoining(false);
      if (res.success) {
        setJoined(true);
        window.history.replaceState(null, '', `/?room=${roomId}`);
      } else { setError(res.error); }
    });
  };

  const handleQuickJoin = (room) => {
    setRoomId(room.id);
    if (!room.isPrivate) {
      socket.emit('join_room', { roomId: room.id, password: '' }, (res) => {
        if (res.success) { setJoined(true); window.history.replaceState(null, '', `/?room=${room.id}`); }
      });
    } else {
        document.getElementById('pass-field')?.focus();
        setError("Enter password for " + room.id);
    }
  };

// --- ROOM LOGIC ---
  useEffect(() => {
    if (!socket) return; 
    
    // Listen IMMEDIATELY, even while still in the lobby!
    socket.on('receive_song', (song) => {
      console.log("🎵 Caught the song from the server!", song.songTitle);
      setCurrentSong(song);
    });
    
    return () => socket.off('receive_song');
  }, [socket]); // Removed 'joined' so it never misses a message

  if (!joined) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 font-sans text-white">
        <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-8">
          <form onSubmit={handleJoin} className="bg-gray-800 p-8 rounded-2xl border border-gray-700 shadow-2xl">
            <h1 className="text-4xl font-black mb-2">Vibe<span className="text-green-500">Sync</span></h1>
            <p className="text-gray-400 mb-6">Create or join a secure room.</p>
            {error && <p className="text-red-400 bg-red-900/20 p-3 rounded mb-4 text-sm font-bold">{error}</p>}
            <div className="space-y-4">
              <input type="text" value={roomId} onChange={e => setRoomId(e.target.value)} placeholder="Room ID" className="w-full bg-gray-900 p-3 rounded-lg border border-gray-700 outline-none focus:border-green-500" />
              <input 
                  type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="e.g. DJ Khaleed" 
                  className="w-full bg-gray-900 text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-green-500 outline-none border border-gray-700"
                />
              <input id="pass-field" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password (Optional)" className="w-full bg-gray-900 p-3 rounded-lg border border-gray-700 outline-none focus:border-green-500" />
            </div>
            <button type="submit" disabled={isJoining} className="w-full bg-green-600 mt-6 py-4 rounded-xl font-bold hover:bg-green-500 transition-all active:scale-95">ENTER ROOM</button>
          </form>

          <div className="bg-gray-800/40 p-8 rounded-2xl border border-gray-700/50">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span> LIVE LOBBY</h2>
            <div className="space-y-3">
              {liveRooms.map(r => (
                <div key={r.id} onClick={() => handleQuickJoin(r)} className="p-4 bg-gray-900 rounded-lg border border-gray-700 hover:border-green-500 cursor-pointer flex justify-between items-center">
                  <div><p className="font-bold">{r.id}</p><p className="text-xs text-gray-500">{r.userCount} listening</p></div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded ${r.isPrivate ? 'bg-red-900/30 text-red-400' : 'bg-green-900/30 text-green-400'}`}>{r.isPrivate ? 'PRIVATE' : 'PUBLIC'}</span>
                </div>
              ))}
              {liveRooms.length === 0 && <p className="text-gray-600 text-center py-10">No public rooms. Be the first!</p>}
            </div>
          </div>
        </div>
      </div>
    );
  }

return (
    <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8">
      {/* Top Header */}
      <div className="max-w-6xl mx-auto flex justify-between items-center mb-8">
        <h1 className="text-2xl font-black">Vibe<span className="text-green-500">Sync</span></h1>
        <div className="text-right">
          <p className="text-xs text-gray-500 font-bold uppercase">Current Room</p>
          <p className="font-mono text-green-400">{roomId}</p>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Search & Chat */}
        <div className="lg:col-span-1">
          <SearchBar roomId={roomId} />
          <ChatBox roomId={roomId} username={username} /> 
        </div>

        {/* RIGHT COLUMN: Player */}
        <div className="lg:col-span-2">
          {currentSong ? (
            <div className="bg-gray-800 p-4 rounded-xl mb-4 border border-gray-700 flex items-center gap-4 animate-fadeIn">
              <img src={currentSong.thumbnail} className="w-20 h-14 object-cover rounded shadow-lg" alt="" />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-green-500 font-bold tracking-widest uppercase">Now Syncing</p>
                <p className="font-bold truncate text-lg">{currentSong.songTitle}</p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-800/50 p-10 rounded-xl mb-4 border border-gray-700 text-center italic text-gray-500 font-medium">
              Search for a track to begin the session...
            </div>
          )}
          
          <SyncAudioPlayer roomId={roomId} currentSong={currentSong} />
        </div>

      </div>
    </div>
  );
};

export default App;