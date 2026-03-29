// client/services/api.js
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

export const searchSongs = async (query) => {
  try {
    const response = await axios.get(`${API_URL}/search`, { params: { q: query } });
    return response.data;
  } catch (error) {
    console.error("Search failed", error);
    return [];
  }
};

export const getAudioStream = async (videoId) => {
  try {
    const response = await axios.get(`${API_URL}/stream`, { params: { videoId } });
    return response.data;
  } catch (error) {
    console.error("Stream fetch failed", error);
    return null;
  }
};