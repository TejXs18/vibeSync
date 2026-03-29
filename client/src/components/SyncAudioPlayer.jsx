import React, { useState, useEffect, useContext, useRef } from 'react';
import YouTube from 'react-youtube';
import { SocketContext } from '../context/SocketContext';
import MusicVisualizer from './MusicVisualizer';

const SyncAudioPlayer = ({ currentSong, roomId }) => {
  const socket = useContext(SocketContext);
  
  const [player, setPlayer] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showSyncOverlay, setShowSyncOverlay] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [queue, setQueue] = useState([]);

  // Memory reference to stop the player from accidentally resetting
  const lastVideoIdRef = useRef(null); 

  const audioUrl = currentSong?.songUrl || null;

  const extractVideoId = (url) => {
    if (!url) return null;
    if (url.length === 11 && !url.includes('/')) return url;
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
  };
  const videoId = extractVideoId(audioUrl);

  const onPlayerReady = (event) => {
    const ytPlayer = event.target;
    setPlayer(ytPlayer);
    setDuration(ytPlayer.getDuration());
    setIsReady(true);

    // Show the green overlay for late joiners
    if (audioUrl) {
      lastVideoIdRef.current = videoId; 
      setShowSyncOverlay(true);
    }
  };

  // --- AUTO-PLAY NEW SONGS ---
  // If we are already in the room and someone picks a new song, auto-play it smoothly!
  useEffect(() => {
    if (isReady && player && videoId) {
      if (videoId !== lastVideoIdRef.current) {
        lastVideoIdRef.current = videoId; 
        if (!showSyncOverlay) {
          player.seekTo(0, true);
          player.playVideo();
          setIsPlaying(true);
        }
      }
    }
  }, [videoId, isReady, player, showSyncOverlay]);

  // --- LATE JOINER SYNC ---
  const handleJoinStream = () => {
    if (!player || !currentSong) return;
    setIsSyncing(true);
    
    // Calculate the target time based on the server's stopwatch
    let targetTime = currentSong.time || 0;
    if (currentSong.isPlaying && currentSong.updatedAt) {
      const secondsPassed = (Date.now() - currentSong.updatedAt) / 1000;
      targetTime += secondsPassed;
    }
    
    // Hide overlay and jump to the time
    setShowSyncOverlay(false);
    player.seekTo(targetTime, true);
    player.playVideo();
    
    setTimeout(() => {
      setIsPlaying(true);
      setIsSyncing(false);
    }, 500);
  };

  // Local UI Slider Update
  useEffect(() => {
    let interval;
    if (isPlaying && player) {
      interval = setInterval(async () => {
        const time = await player.getCurrentTime();
        if (time && Math.abs(time - currentTime) > 0.5) setCurrentTime(time);
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, player, currentTime]);

  // --- SOCKET LISTENERS ---
  useEffect(() => {
    if (!socket) return;

    socket.on('queue_updated', (updatedQueue) => setQueue(updatedQueue));
    
    if (player && isReady) {
      socket.on('receive_play', (time) => {
        if (typeof time === 'number') player.seekTo(time, true);
        player.playVideo();
        setIsPlaying(true);
      });
      socket.on('receive_pause', () => { 
        player.pauseVideo(); 
        setIsPlaying(false); 
      });
      socket.on('receive_seek', (time) => { 
        player.seekTo(time, true); 
        setCurrentTime(time); 
      });
    }

    return () => {
      socket.off('queue_updated');
      socket.off('receive_play');
      socket.off('receive_pause');
      socket.off('receive_seek');
    };
  }, [socket, player, isReady]);

  // --- MASTER CONTROLS ---
  // Clicking these forces the entire room to snap to YOUR exact time
  const handlePlayPause = async () => {
    if (!player || !isReady) return;
    if (isPlaying) {
      player.pauseVideo();
      socket.emit('send_pause', roomId);
      setIsPlaying(false);
    } else {
      player.playVideo();
      const time = await player.getCurrentTime();
      socket.emit('send_play', { roomId, time: time || 0 });
      setIsPlaying(true);
    }
  };

  const handleSeekBar = (e) => {
    if (!isReady || !player) return;
    const t = Number(e.target.value);
    player.seekTo(t, true);
    setCurrentTime(t);
    socket.emit('send_seek', { roomId, time: t });
  };

  const handleSongEnd = () => {
    setIsPlaying(false);
    socket.emit('play_next', roomId);
  };

  const formatTime = (s) => isNaN(s) ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  
  // Player options
  const opts = { height: '0', width: '0', playerVars: { autoplay: 0, controls: 0, disablekb: 1 } };

  return (
    <div className="w-full bg-gray-800 p-6 rounded-xl border border-gray-700 relative shadow-2xl">
      {videoId && (
        <div className="hidden">
          {/* I REMOVED THE GLITCHY onPlay PROP FROM HERE */}
          <YouTube videoId={videoId} opts={opts} onReady={onPlayerReady} onEnd={handleSongEnd} />
        </div>
      )}

      {showSyncOverlay && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-50 rounded-xl">
          <p className="text-green-400 font-bold mb-3 animate-pulse">● LIVE AUDIO DETECTED</p>
          <button onClick={handleJoinStream} disabled={isSyncing} className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-full shadow-lg transform transition active:scale-95">
            {isSyncing ? 'JOINING...' : 'CLICK TO JOIN STREAM'}
          </button>
        </div>
      )}

      {isPlaying && <div className="absolute top-0 left-0 w-full h-full bg-green-500/5 blur-3xl rounded-xl pointer-events-none transition-opacity duration-1000"></div>}
      <div className="flex justify-center mb-2 relative z-10">
        <MusicVisualizer isPlaying={isPlaying} />
      </div>

      <div className="mt-4 relative z-10">
        <input type="range" min="0" max={duration || 0} value={currentTime} onChange={handleSeekBar} disabled={!isReady || isSyncing} className={`w-full h-2 rounded-lg appearance-none cursor-pointer transition-all ${isReady ? 'bg-gray-600 accent-green-400' : 'bg-gray-700 accent-gray-500 cursor-not-allowed'}`} />
        <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono tracking-widest">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      <div className="flex justify-center mt-6 relative z-10">
        <button onClick={handlePlayPause} disabled={!isReady || isSyncing} className={`px-8 py-3 rounded-full font-black text-lg shadow-lg tracking-wider transform transition-all duration-200 active:scale-95 flex items-center gap-2 ${(!isReady || isSyncing) ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : isPlaying ? 'bg-yellow-400 hover:bg-yellow-300 text-yellow-900 ring-2 ring-yellow-400/50' : 'bg-green-500 hover:bg-green-400 text-green-900 ring-2 ring-green-500/50'}`}>
          {isPlaying ? <><span>⏸</span> PAUSE</> : <><span>▶</span> PLAY LIVE</>}
        </button>
      </div>

      {queue.length > 0 && (
        <div className="mt-8 pt-6 border-t border-gray-700 relative z-10">
          <h3 className="text-sm font-bold text-gray-400 mb-4 tracking-wider flex items-center justify-between">
            <span>UPCOMING IN QUEUE</span>
            <span className="bg-gray-700 text-white px-2 py-1 rounded-full text-xs">{queue.length}</span>
          </h3>
          <div className="space-y-3 max-h-40 overflow-y-auto custom-scrollbar pr-2">
            {queue.map((song, i) => (
              <div key={i} className="flex items-center gap-3 bg-gray-900/50 p-2 rounded border border-gray-700/50">
                <span className="text-gray-500 font-mono text-xs w-4">{i + 1}.</span>
                <img src={song.thumbnail} className="w-10 h-8 object-cover rounded" alt="thumb" />
                <p className="text-sm text-gray-300 truncate flex-1 font-semibold">{song.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncAudioPlayer;