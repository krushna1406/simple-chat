const { saveMessage } = require('../db/messageQueries');

function registerMessageHandlers(io, socket) {
   socket.on('chat message', (text) => {
      if (typeof text !== 'string' || !text.trim() || text.length > 500) return;

      const room = socket.data.room;
      const name = socket.data.name;

      if (!room || !name) return;

      try {
         const result = saveMessage.run(room, name, text.trim());
         const newMsg = {
            id: Number(result.lastInsertRowid),
            name,
            text: text.trim(),
            room,
            timeStamp: new Date()
         };
         io.to(room).emit('newMessage', newMsg);
      } catch(err) {
         console.error('Error saving message:', err);
         socket.emit('message error', 'Unable to send message. Please try again.');
      }
      
   });
}

module.exports = { registerMessageHandlers };