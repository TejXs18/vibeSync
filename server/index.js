const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const ytSearch = require('yt-search'); 
require('dotenv').config();

const app = express();
const server = http.createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST'],
  credentials: true
}));
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

/* ================= STATE ================= */
const roomQueues = {};
const roomPasswords = {};
const currentSongs = {}; 
const roomMessages = {}; 

/* ================= API ================= */
app.get('/api/search', async (req, res) => {
  try {
    const q = req.query.q;
    if (!q) return res.status(400).json({ error: 'Query required' });
    const r = await ytSearch(q);
    // Increased to 10 results for better scrolling
    const results = r.videos.slice(0, 10).map(v => ({
      videoId: v.videoId, title: v.title, thumbnail: v.thumbnail, url: v.url, duration: v.timestamp
    }));
    res.json(results);
  } catch (err) { res.status(500).json({ error: 'Search failed' }); }
});

app.get('/api/rooms', (req, res) => {
  const activeRooms = [];
  for (const roomId in roomPasswords) {
    const clients = io.sockets.adapter.rooms.get(roomId);
    if (clients && clients.size > 0) {
      activeRooms.push({ id: roomId, isPrivate: roomPasswords[roomId] !== "", userCount: clients.size });
    }
  }
  res.json(activeRooms);
});

/* ================= SOCKET HANDLING ================= */
io.on('connection', socket => {

  // 1. JOIN ROOM (With Passwords!)
  socket.on('join_room', ({ roomId, password }, cb) => {
    if (!roomPasswords[roomId]) {
      roomPasswords[roomId] = password || ""; 
      roomQueues[roomId] = [];
    } else if (roomPasswords[roomId] !== (password || "")) {
      return cb({ success: false, error: "Incorrect room password." });
    }
    socket.join(roomId);
    cb({ success: true });
    
    // Sync the new user immediately!
    socket.emit('queue_updated', roomQueues[roomId] || []);
    if (currentSongs[roomId]) {
        socket.emit('receive_song', currentSongs[roomId]);
    }
  });

  // 2. PLAY NOW (From SearchBar)
  socket.on('select_song', (data) => {
    const songState = { 
      roomId: data.roomId,
      songUrl: data.songUrl || data.url, 
      songTitle: data.songTitle || data.title, 
      thumbnail: data.thumbnail, 
      time: 0, 
      updatedAt: Date.now(), 
      isPlaying: true 
    };
    currentSongs[data.roomId] = songState;
    io.to(data.roomId).emit('receive_song', songState);
  });

  // 3. ADD TO QUEUE (NEW! Matches the new SearchBar)
  socket.on('add_to_queue', (data) => {
    const { roomId, video } = data;
    if (!roomQueues[roomId]) roomQueues[roomId] = [];
    
    roomQueues[roomId].push(video);
    // Tell everyone in the room to update their queue UI
    io.to(roomId).emit('queue_updated', roomQueues[roomId]);
  });

  // 4. AUTO-PLAY NEXT SONG
  socket.on('play_next', (roomId) => {
    if (roomQueues[roomId] && roomQueues[roomId].length > 0) {
      const next = roomQueues[roomId].shift();
      const songState = { 
        roomId, 
        songUrl: next.url, 
        songTitle: next.title, 
        thumbnail: next.thumbnail, 
        time: 0, 
        updatedAt: Date.now(), 
        isPlaying: true 
      };
      currentSongs[roomId] = songState; 
      io.to(roomId).emit('receive_song', songState);
      io.to(roomId).emit('queue_updated', roomQueues[roomId]);
    }
  });

  // 5. VIDEO SYNC CONTROLS
  socket.on('send_play', ({ roomId, time }) => {
    if (currentSongs[roomId]) {
      currentSongs[roomId].time = time;
      currentSongs[roomId].updatedAt = Date.now();
      currentSongs[roomId].isPlaying = true;
    }
    socket.to(roomId).emit('receive_play', time);
  });

  socket.on('send_seek', ({ roomId, time }) => {
    if (currentSongs[roomId]) {
      currentSongs[roomId].time = time;
      currentSongs[roomId].updatedAt = Date.now();
    }
    socket.to(roomId).emit('receive_seek', time);
  });

  socket.on('send_pause', (roomId) => {
    if (currentSongs[roomId]) currentSongs[roomId].isPlaying = false;
    socket.to(roomId).emit('receive_pause');
  });

  // 6. CHAT LOGIC
  socket.on('get_chat_history', (roomId, cb) => {
    cb(roomMessages[roomId] || []);
  });

  socket.on('send_message', ({ roomId, username, text }) => {
    if (!roomMessages[roomId]) roomMessages[roomId] = [];
    
    const msg = { 
      id: Date.now().toString(), 
      username: username || "Guest", 
      text, 
      time: Date.now() 
    };
    
    roomMessages[roomId].push(msg);
    
    if (roomMessages[roomId].length > 50) {
      roomMessages[roomId].shift(); // Keep only last 50 messages
    }
    
    io.to(roomId).emit('receive_message', msg);
  });

  socket.on('disconnect', () => {
    // Standard disconnect logic
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));