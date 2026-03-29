import React, { useState } from 'react';

const ShareButton = ({ roomId }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const inviteLink = `${window.location.origin}/?room=${roomId}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
    }
  };

  return (
    <button
      onClick={handleCopyLink}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all duration-300 transform active:scale-95 shadow-lg
        ${copied ? 'bg-green-500 text-white' : 'bg-gray-700 hover:bg-gray-600 text-green-400 border border-gray-600'}`}
    >
      {copied ? 'COPIED!' : 'SHARE ROOM'}
    </button>
  );
};

export default ShareButton;