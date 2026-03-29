// client/src/components/MusicVisualizer.jsx
import React from 'react';

const MusicVisualizer = ({ isPlaying }) => {
  return (
    <div className="flex justify-center items-end h-16 gap-1 mb-4">
      {/* Generate 5 bars with different animation delays */}
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`w-3 bg-green-500 rounded-t-md transition-all duration-300 ${
            isPlaying ? 'animate-music-bar' : 'h-1'
          }`}
          style={{
            // Randomize height slightly for natural look
            height: isPlaying ? undefined : '4px',
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
      
      {/* Inline styles for the keyframes (or put in index.css) */}
      <style>{`
        @keyframes bounce {
          0%, 100% { height: 10px; opacity: 0.5; }
          50% { height: 60px; opacity: 1; }
        }
        .animate-music-bar {
          animation: bounce 0.6s infinite ease-in-out alternate;
        }
      `}</style>
    </div>
  );
};

export default MusicVisualizer;