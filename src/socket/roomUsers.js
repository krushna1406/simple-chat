// Who is in which room right now: socket id -> { name, room }
const roomUsers = new Map();

// Send the list of names in a room to everyone in that room
function sendRoomUsers(io, room) {
   const names = [];

   roomUsers.forEach((user) => {
      if (user.room === room) names.push(user.name);
   });

   io.to(room).emit('room users', names);
}

// Called when a user joins or switches room
function setRoomUser(io, socket, room) {
   const oldUser = roomUsers.get(socket.id);

   roomUsers.set(socket.id, { name: socket.data.name, room });

   if (oldUser) sendRoomUsers(io, oldUser.room);
   sendRoomUsers(io, room);
}

function registerRoomUserHandlers(io, socket) {
   socket.on('disconnect', () => {
      const user = roomUsers.get(socket.id);
      if (!user) return;

      roomUsers.delete(socket.id);
      sendRoomUsers(io, user.room);
   });
}

module.exports = { setRoomUser, registerRoomUserHandlers };