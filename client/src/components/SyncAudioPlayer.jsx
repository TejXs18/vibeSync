import React, { useState, useEffect, useContext } from 'react';
import YouTube from 'react-youtube';
import { SocketContext } from '../context/socket';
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
  const [hasJoinedSession, setHasJoinedSession] = useState(false);
  
  // Volume controls
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);

  const audioUrl = currentSong?.songUrl || null;

  const extractVideoId = (url) => {
    if (!url) return null;
    if (url.length === 11 && !url.includes('/')) return url;
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
  };
  const videoId = extractVideoId(audioUrl);

  const calculateTargetTime = () => {
    if (!currentSong) return 0;
    let target = currentSong.time || 0;
    if (currentSong.isPlaying && currentSong.updatedAt) {
      const elapsed = (Date.now() - currentSong.updatedAt) / 1000;
      target += elapsed;
    }
    return target;
  };

  const onPlayerReady = (event) => {
    const ytPlayer = event.target;
    setPlayer(ytPlayer);
    setDuration(ytPlayer.getDuration() || 0);
    ytPlayer.setVolume(isMuted ? 0 : volume);
    setIsReady(true);

    if (audioUrl) {
      if (!hasJoinedSession) {
        setShowSyncOverlay(true);
      } else {
        const target = calculateTargetTime();
        ytPlayer.seekTo(target, true);
        if (currentSong?.isPlaying !== false) {
          ytPlayer.playVideo();
          setIsPlaying(true);
        }
      }
    }
  };

  const handleJoinStream = () => {
    if (!player || !currentSong) return;
    setIsSyncing(true);
    
    setHasJoinedSession(true);
    setShowSyncOverlay(false);
    
    const targetTime = calculateTargetTime();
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
        try {
          const time = await player.getCurrentTime();
          if (typeof time === 'number') setCurrentTime(time);
        } catch (err) {
          // player destroyed or transitioning
        }
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, player]);

  // Handle song resets
  useEffect(() => {
    if (!currentSong) {
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setShowSyncOverlay(false);
    }
  }, [currentSong]);

  // ISOLATED QUEUE LISTENER
  useEffect(() => {
    if (!socket) return;
    const handleQueueUpdate = (updatedQueue) => setQueue(updatedQueue || []);
    socket.on('queue_updated', handleQueueUpdate);
    return () => socket.off('queue_updated', handleQueueUpdate);
  }, [socket]);

  // ISOLATED PLAYER LISTENERS
  useEffect(() => {
    if (!socket || !player || !isReady) return;

    const handlePlay = (time) => {
      if (typeof time === 'number') player.seekTo(time, true);
      player.playVideo();
      setIsPlaying(true);
    };
    const handlePause = () => { player.pauseVideo(); setIsPlaying(false); };
    const handleSeek = (time) => { player.seekTo(time, true); setCurrentTime(time); };

    socket.on('receive_play', handlePlay);
    socket.on('receive_pause', handlePause);
    socket.on('receive_seek', handleSeek);

    return () => {
      socket.off('receive_play', handlePlay);
      socket.off('receive_pause', handlePause);
      socket.off('receive_seek', handleSeek);
    };
  }, [socket, player, isReady]);

  // Volume change handler
  const handleVolumeChange = (e) => {
    const newVol = Number(e.target.value);
    setVolume(newVol);
    if (newVol > 0 && isMuted) setIsMuted(false);
    if (player && typeof player.setVolume === 'function') {
      player.setVolume(newVol);
    }
  };

  const toggleMute = () => {
    if (!player) return;
    if (isMuted) {
      setIsMuted(false);
      player.setVolume(volume);
    } else {
      setIsMuted(true);
      player.setVolume(0);
    }
  };

  // MASTER CONTROLS
  const handlePlayPause = async () => {
    if (!player || !isReady) return;
    
    setHasJoinedSession(true);
    setShowSyncOverlay(false);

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

  const handleSkipSong = () => {
    if (!socket) return;
    socket.emit('skip_song', roomId);
  };

  const handleRemoveFromQueue = (index) => {
    if (!socket) return;
    socket.emit('remove_from_queue', { roomId, index });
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

  const formatTime = (s) => isNaN(s) || s < 0 ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  
  const opts = { height: '0', width: '0', playerVars: { autoplay: 0, controls: 0, disablekb: 1 } };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-800 p-4 md:p-6 rounded-xl border border-gray-700 relative shadow-2xl">
      {videoId && (
        <div className="absolute opacity-0 pointer-events-none w-0 h-0 overflow-hidden -z-50">
          <YouTube key={videoId} videoId={videoId || ""} opts={opts} onReady={onPlayerReady} onEnd={handleSongEnd} />
        </div>
      )}

      {showSyncOverlay && currentSong && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center z-50 rounded-xl p-4">
          <p className="text-green-400 font-bold mb-3 animate-pulse flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-green-400 rounded-full"></span>
            LIVE STREAM DETECTED
          </p>
          <p className="text-gray-300 text-xs mb-4 text-center max-w-xs">{currentSong.songTitle}</p>
          <button 
            type="button"
            onClick={handleJoinStream} 
            disabled={isSyncing} 
            className="px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-full shadow-lg transform transition active:scale-95 text-sm tracking-wide"
          >
            {isSyncing ? 'JOINING SESSION...' : 'CLICK TO LISTEN ALIVE'}
          </button>
        </div>
      )}

      {isPlaying && <div className="absolute top-0 left-0 w-full h-full bg-green-500/5 blur-3xl rounded-xl pointer-events-none transition-opacity duration-1000"></div>}
      
      <div className="flex justify-center mb-2 relative z-10">
        <MusicVisualizer isPlaying={isPlaying} />
      </div>

      <div className="mt-4 relative z-10">
        <input 
          type="range" 
          min="0" 
          max={duration || 0} 
          value={currentTime} 
          onChange={handleSeekBar} 
          disabled={!isReady || isSyncing || !currentSong} 
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer transition-all ${isReady && currentSong ? 'bg-gray-600 accent-green-400' : 'bg-gray-700 accent-gray-500 cursor-not-allowed'}`} 
        />
        <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono tracking-widest">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Main Play & Skip Controls */}
      <div className="flex justify-center items-center gap-4 mt-6 relative z-10">
        <button 
          type="button"
          onClick={handlePlayPause} 
          disabled={!isReady || isSyncing || !currentSong} 
          className={`px-8 py-3 rounded-full font-black text-base shadow-lg tracking-wider transform transition-all duration-200 active:scale-95 flex items-center gap-2 ${(!isReady || isSyncing || !currentSong) ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : isPlaying ? 'bg-yellow-400 hover:bg-yellow-300 text-yellow-950 ring-2 ring-yellow-400/50' : 'bg-green-500 hover:bg-green-400 text-green-950 ring-2 ring-green-500/50'}`}
        >
          {isPlaying ? <><span>⏸</span> PAUSE</> : <><span>▶</span> PLAY LIVE</>}
        </button>

        <button
          type="button"
          onClick={handleSkipSong}
          disabled={!currentSong && queue.length === 0}
          className="p-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed text-gray-200 rounded-full font-bold transition-all border border-gray-600 active:scale-95 shadow-md"
          title="Skip track"
        >
          ⏭
        </button>
      </div>

      {/* Volume Control Bar */}
      <div className="flex items-center justify-center gap-3 mt-5 relative z-10 pt-4 border-t border-gray-700/60">
        <button 
          type="button"
          onClick={toggleMute}
          disabled={!player}
          className="text-gray-400 hover:text-white transition-colors text-sm"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted || volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊'}
        </button>
        <input 
          type="range"
          min="0"
          max="100"
          value={isMuted ? 0 : volume}
          onChange={handleVolumeChange}
          disabled={!player}
          className="w-28 h-1.5 bg-gray-700 accent-green-400 rounded-lg appearance-none cursor-pointer"
        />
        <span className="text-[10px] font-mono text-gray-400 w-6">{isMuted ? 0 : volume}%</span>
      </div>

      {queue.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-700 relative z-10 animate-fadeIn">
          <h3 className="text-xs font-bold text-gray-400 mb-3 tracking-wider flex items-center justify-between">
            <span>UPCOMING IN QUEUE</span>
            <span className="bg-gray-700 text-white px-2 py-0.5 rounded-full text-[10px] font-mono">{queue.length}</span>
          </h3>
          <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
            {queue.map((song, i) => (
              <div key={i} className="flex items-center gap-2.5 bg-gray-900/60 p-2 rounded-lg border border-gray-700/50 group">
                <span className="text-gray-500 font-mono text-xs w-4 text-center">{i + 1}.</span>
                <img src={song.thumbnail} className="w-10 h-7 object-cover rounded shadow-sm border border-gray-800" alt="thumb" />
                <p className="text-xs text-gray-200 truncate flex-1 font-semibold">{song.title}</p>
                <button
                  type="button"
                  onClick={() => handleRemoveFromQueue(i)}
                  className="text-gray-500 hover:text-red-400 p-1 transition-colors text-xs font-bold"
                  title="Remove from queue"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SyncAudioPlayer;
