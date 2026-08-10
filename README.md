# 🎵 VibeSync — Real-Time Collaborative Music Platform

> **Listen together in perfect sync.** VibeSync is a modern, real-time web platform built for synchronous music listening, collaborative queue management, and live room chatting.

![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

---

## ✨ Features

- 🎧 **Server-Authoritative Real-Time Sync**: Sub-second playback synchronization (Play, Pause, Seek, and Song transitions) across all listeners in a room via WebSockets.
- 🔐 **Public & Password-Protected Rooms**: Create public rooms for anyone to join or lock private rooms with custom passwords.
- 📡 **Live Lobby**: Real-time room directory showing active rooms, public/private status, and live listener counts updating every few seconds.
- 🔍 **YouTube Music Search**: Direct YouTube track search with instant **PLAY NOW** and **+ QUEUE** buttons, clear input action, and duration metadata.
- 🎶 **Collaborative Queue Management**: Add tracks to the room queue, skip tracks (⏭), or delete individual items (✕) from upcoming songs.
- 💬 **Live In-Room Chat**: Integrated real-time chat box per room with username tags, timestamps, and history retention.
- 🔊 **Full Player Controls**: Play/Pause toggle, Seek slider, Volume slider (0-100%), Mute/Unmute toggle, and dynamic animated music visualizer bars.
- 🔗 **Instant Room Invite Links**: One-click **SHARE ROOM** button to copy shareable invite links directly to your clipboard.
- 🧹 **Automatic Room Cleanup**: Automatically purges empty room memory state, queues, and passwords when all listeners disconnect, ensuring room names can be reused smoothly.

---

## 🏗️ System Architecture

```mermaid
graph TD
    UserA[Client A / Host] -->|Socket.IO Events| Server[Node.js + Socket.IO Server]
    UserB[Client B / Listener] -->|Socket.IO Events| Server
    UserC[Client C / Listener] -->|Socket.IO Events| Server
    
    Server -->|1. Broadcast state / play / pause / seek| UserA
    Server -->|1. Broadcast state / play / pause / seek| UserB
    Server -->|1. Broadcast state / play / pause / seek| UserC
    
    Server -->|2. Search API via yt-search| YouTube[YouTube Data]
```

---

## 🛠️ Tech Stack

### **Frontend (`/client`)**
- **Framework**: React 19 + Vite 7
- **Styling**: TailwindCSS (Dark Glassmorphism UI)
- **Audio Engine**: `react-youtube` wrapper for YouTube IFrame API
- **Real-Time Client**: `socket.io-client`
- **HTTP Client**: Axios & Fetch API

### **Backend (`/server`)**
- **Runtime**: Node.js
- **Framework**: Express 5
- **Real-Time Server**: Socket.IO 4
- **Search Engine**: `yt-search`
- **Utility Modules**: `dotenv`, `cors`

---

## ⚡ Quick Start Guide

### **Prerequisites**
- **Node.js** (v18.0 or higher recommended)
- **npm** (v9.0 or higher)

---

### **1. Clone & Install Dependencies**

```bash
# Clone the repository
git clone https://github.com/TejXs18/vibeSync.git
cd vibeSync

# Install Server dependencies
cd server
npm install

# Install Client dependencies
cd ../client
npm install
```

---

### **2. Running Locally**

#### **Step A: Start the Backend Server**
```bash
cd server
npm start
```
> Server runs on `http://localhost:5000`

#### **Step B: Start the Frontend Client**
```bash
cd client
npm run dev
```
> Client runs on `http://localhost:5173`

---

## 🔌 Socket.IO Events API

| Event Name | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `join_room` | Client ➔ Server | `{ roomId, password }` | Requests to join a room; receives queue & current song. |
| `leave_room` | Client ➔ Server | `roomId` | Unsubscribes socket from room & updates active count. |
| `select_song` | Client ➔ Server | `{ roomId, songUrl, songTitle, thumbnail }` | Immediately changes current playing song for the room. |
| `add_to_queue` | Client ➔ Server | `{ roomId, video }` | Appends a video track to the room's shared queue. |
| `remove_from_queue` | Client ➔ Server | `{ roomId, index }` | Removes item at index from room queue. |
| `skip_song` / `play_next` | Client ➔ Server | `roomId` | Advances room playback to the next item in queue. |
| `send_play` | Client ➔ Server | `{ roomId, time }` | Broadcasts playback resume command at specific time offset. |
| `send_pause` | Client ➔ Server | `roomId` | Broadcasts playback pause command to all listeners. |
| `send_seek` | Client ➔ Server | `{ roomId, time }` | Broadcasts seek position update across all clients. |
| `send_message` | Client ➔ Server | `{ roomId, username, text }` | Sends chat message to room history and broadcasts to users. |
| `receive_song` | Server ➔ Client | `songState` | Emits current song metadata and playback timestamps. |
| `queue_updated` | Server ➔ Client | `queueArray` | Emits updated list of queued songs. |
| `user_count_updated` | Server ➔ Client | `countNumber` | Emits updated count of active listeners in room. |

---

## 📁 Project Directory Structure

```text
d:\music-collab-live
├── client/                      # Frontend React Application
│   ├── public/                  # Static assets
│   ├── src/
│   │   ├── components/          # Reusable UI Components
│   │   │   ├── ChatBox.jsx      # In-room live chat
│   │   │   ├── MusicVisualizer.jsx # Dynamic bar animations
│   │   │   ├── RoomJoin.jsx     # Room join helper
│   │   │   ├── SearchBar.jsx    # Music search & toast notifications
│   │   │   ├── ShareButton.jsx  # One-click invite link copier
│   │   │   └── SyncAudioPlayer.jsx # Audio player & queue controls
│   │   ├── context/             # Socket Context Providers
│   │   │   ├── SocketContext.jsx
│   │   │   └── socket.js
│   │   ├── App.jsx              # Main App & Lobby Component
│   │   ├── App.css              # Global layout styles
│   │   ├── index.css            # Tailwind & scrollbar directives
│   │   └── main.jsx             # React DOM root entry
│   ├── package.json
│   └── vite.config.js
│
├── server/                      # Backend Node.js Express Server
│   ├── controllers/             # Room logic handlers
│   ├── utils/                   # Search & API helpers
│   ├── index.js                 # Server entry & Socket.IO handlers
│   └── package.json
│
└── README.md                    # Project documentation
```

---

## 🌟 Visual Preview & Features Highlights

- 🎨 **Dark Mode Glassmorphism Interface**: Sleek green accent palette with smooth CSS transitions and neon glows.
- ⚡ **Zero Audio Lag**: Synchronized seek compensation algorithm calculates exact song playback offsets down to the millisecond.
- 📱 **Fully Responsive**: Designed for Mobile, Tablet, and Desktop screens.

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).
