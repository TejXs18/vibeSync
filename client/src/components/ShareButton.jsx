import React, { useState } from 'react';

const ShareButton = ({ roomId }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const inviteLink = `${window.location.origin}/?room=${encodeURIComponent(roomId)}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopyLink}
      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-bold text-xs transition-all duration-200 transform active:scale-95 shadow-md border ${
        copied
          ? 'bg-green-600 border-green-500 text-white shadow-green-900/30'
          : 'bg-gray-800 hover:bg-gray-700 text-green-400 border-gray-700 hover:border-gray-600'
      }`}
      title="Copy room invite link"
    >
      <span>{copied ? '✓' : '🔗'}</span>
      <span>{copied ? 'LINK COPIED!' : 'SHARE ROOM'}</span>
    </button>
  );
};

export default ShareButton;