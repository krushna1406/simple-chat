function registerTypingHandlers(io, socket) {
   function tellOthers(event) {
      const { room, name } = socket.data;
      if (!room || !name) return;

      socket.to(room).emit(event, { id: socket.id, name });
   }

   socket.on('typing', () => tellOthers('typing'));
   socket.on('stop typing', () => tellOthers('stop typing'));

   socket.on('disconnect', () => tellOthers('stop typing'));
}

module.exports = { registerTypingHandlers };