// server/utils/pipedApi.js
const ytSearch = require('yt-search');

const searchMusic = async (query) => {
  try {
    const result = await ytSearch(query);
    return result.videos.slice(0, 5).map(item => ({
      title: item.title,
      uploaderName: item.author.name,
      thumbnail: item.thumbnail,
      url: item.url, 
      duration: item.timestamp
    }));
  } catch (error) {
    console.error('Search Error:', error.message);
    return [];
  }
};

const getStreamUrl = async (videoId) => {
  try {
    const youtubeUrl = videoId.includes('http') ? videoId : `https://www.youtube.com/watch?v=${videoId}`;
    const myProxyUrl = `http://localhost:5000/stream?url=${encodeURIComponent(youtubeUrl)}`;

    return {
      streamUrl: myProxyUrl, 
      title: "Playing Full Song", 
      thumbnail: "" 
    };
  } catch (error) {
    console.error('API Error:', error.message);
    return null;
  }
};

module.exports = { searchMusic, getStreamUrl };