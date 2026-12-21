const { savePresenceEvent } = require('../db/presenceQueries');

const onlineUsers = new Map();
const DISCONNECT_DELAY = 3000;

function registerUser(socket, clientId, name) {
   const existingUser = onlineUsers.get(clientId);

   if (existingUser) {
      if (existingUser.disconnectTimer) {
         clearTimeout(existingUser.disconnectTimer);
      }

      existingUser.disconnectTimer = null;
      existingUser.socketId = socket.id;
      existingUser.name = name.trim();
   } else {
      onlineUsers.set(clientId, {
         name: name.trim(),
         socketId: socket.id,
         disconnectTimer: null
      });

      try {
         const result = savePresenceEvent.run(clientId, name.trim(),'joined');

         socket.broadcast.emit('user joined', {
            id: result.lastInsertRowid,
            name: name.trim(),
            event: 'joined',
            text: `${name.trim()} joined`
         });
      } catch(err){
         console.error('Error saving join event:', err);
      }
   }

   socket.data.clientId = clientId;
   socket.data.name = name.trim();
}

function registerPresenceHandlers(io, socket) {
   socket.on('disconnect', () => {
      const clientId = socket.data.clientId;
      const user = onlineUsers.get(clientId);

      if (!user || user.socketId !== socket.id) return;

      console.log(`${user.name} disconnected. Waiting for reconnection...`);

      user.disconnectTimer = setTimeout(() => {
         const currentUser = onlineUsers.get(clientId);

         if (!currentUser || currentUser.socketId !== socket.id) return;

         onlineUsers.delete(clientId);

         try{
            const result = savePresenceEvent.run(clientId, currentUser.name, 'left');

            io.emit('user left', {
               id: result.lastInsertRowid,
               name: currentUser.name,
               event: 'left',
               text: `${currentUser.name} left`
            });
         } catch(err) {
            console.error('Error saving leave event: ', err);
         }

         console.log(`${currentUser.name} left ChatPulse`);
      }, DISCONNECT_DELAY);
   });
}

module.exports = { registerUser, registerPresenceHandlers };