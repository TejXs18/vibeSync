// server/controllers/roomController.js

const validateRoom = (roomId) => {
  // Add logic here if you want to restrict room IDs
  // e.g., must be 6 characters, alphanumeric
  const regex = /^[a-zA-Z0-9]+$/;
  return regex.test(roomId);
};

module.exports = { validateRoom };