const { getRooms } = require('../db/roomQueries');
const { registerRoomHandlers } = require('./rooms');
const { registerMessageHandlers } = require('./messages');
const { registerPresenceHandlers } = require('./presence');
const { registerRoomUserHandlers } = require('./roomUsers');
const { registerTypingHandlers } = require('./typing');
const { registerReactionHandlers } = require('./reactions');

function setupSocket(io) {
   io.on('connection', (socket) => {
      console.log('User Connected:', socket.id);

      try {
         socket.emit('room list', getRooms.all());
      } catch (err) {
         console.error('Error loading rooms:', err);
      }

      registerRoomHandlers(io, socket);
      registerMessageHandlers(io, socket);
      registerPresenceHandlers(io, socket);
      registerRoomUserHandlers(io, socket);
      registerTypingHandlers(io, socket);
      registerReactionHandlers(io, socket);
   });
}

module.exports = setupSocket;