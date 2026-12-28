const { getRoomMessages } = require('../db/messageQueries');
const { getPresenceHistory } = require('../db/presenceQueries');
const { findRoom, createRoom } = require('../db/roomQueries');
const { getReactions } = require('../db/reactionQueries');
const { registerUser } = require('./presence');
const { setRoomUser } = require('./roomUsers');

function switchRoom(io, socket, room) {
   const previousRoom = socket.data.room;

   if (previousRoom === room) return;

   if (previousRoom) {
      // remove my typing indicator from the old room
      socket.to(previousRoom).emit('stop typing', { id: socket.id, name: socket.data.name });
      socket.leave(previousRoom);
   }

   socket.data.room = room;
   socket.join(room);
   socket.emit('room joined', room);
   setRoomUser(io, socket, room);

   console.log(`${socket.data.name} entered ${room}`);

   try {
      const presenceHistory = getPresenceHistory
         .all(socket.data.clientId, socket.data.clientId)
         .reverse();

      socket.emit('presence history', presenceHistory);
   } catch (err) {
      console.error('Error loading presence history:', err);
   }

   try {
      const roomMessages = getRoomMessages.all(room).reverse();
      roomMessages.forEach((message) => {
         message.reactions = getReactions(message.id);
      });
      socket.emit('history', roomMessages);
   } catch (err) {
      console.error('Error loading room messages:', err);
      socket.emit('message error', 'Unable to load messages.');
   }
}

function registerRoomHandlers(io, socket) {
   socket.on('join room', (data) => {
      if (!data || typeof data !== 'object') return;

      const { name, room, clientId } = data;

      if (
         typeof name !== 'string' ||
         typeof room !== 'string' ||
         typeof clientId !== 'string'
      ) return;

      if (
         !name ||
         name.length > 30
      ) return;

      registerUser(socket, clientId, name);

      const existingRoom = findRoom.get(room);

      if (!existingRoom) {
         socket.emit('room error', 'This room does not exist.');
         return;
      }
      switchRoom(io, socket, existingRoom.name);
   });

   socket.on('create room', (roomName) => {
      if (typeof roomName !== 'string') return;

      roomName = roomName.trim();

      if (!roomName || roomName.length > 30) {
         socket.emit('room error', 'Room name must be between 1 and 30 characters.');
         return;
      }

      const defaultRooms = ['General', 'Study', 'Random'];

      if (defaultRooms.some(room => room.toLowerCase() === roomName.toLowerCase())) {
         socket.emit('room error', 'This room already exists.');
         return;
      }

      if (!socket.data.name) {
         socket.emit('room error', 'Please join ChatPulse first.');
         return;
      }

      try {
         if (findRoom.get(roomName)) {
            socket.emit('room error', 'A room with this name already exists.');
            return;
         }

         createRoom.run(roomName, socket.data.name);

         const newRoom = {
            name: roomName,
            created_by: socket.data.name
         };

         io.emit('room created', newRoom);

         switchRoom(io, socket, roomName);

         console.log(`${socket.data.name} created room: ${roomName}`);

      } catch (err) {
         console.error('Error creating room:', err);
         socket.emit('room error', 'Unable to create room. Please try again.');
      }
   });
}

module.exports = { registerRoomHandlers };