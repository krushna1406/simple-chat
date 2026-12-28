const {
   findMessage,
   findReaction,
   saveReaction,
   deleteReaction,
   getReactions
} = require('../db/reactionQueries');

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🎉'];

function registerReactionHandlers(io, socket) {
   socket.on('toggle reaction', (data) => {
      if (!data || typeof data !== 'object') return;

      const { messageId, emoji } = data;
      const room = socket.data.room;
      const name = socket.data.name;

      if (!room || !name) return;
      if (!Number.isInteger(messageId) || !EMOJIS.includes(emoji)) return;

      try {
         const message = findMessage.get(messageId);

         // Only react to other users' messages in the current room
         if (!message || message.room !== room || message.name === name) return;

         const oldReaction = findReaction.get(messageId, name);

         if (oldReaction && oldReaction.emoji === emoji) {
            // Same emoji clicked again: remove it
            deleteReaction.run(messageId, name);
         } else {
            // First reaction, or a different emoji: save the new one
            saveReaction.run(messageId, name, emoji);
         }

         io.to(room).emit('reaction updated', {
            messageId,
            reactions: getReactions(messageId)
         });
      } catch (err) {
         console.error('Error saving reaction:', err);
         socket.emit('message error', 'Unable to add reaction. Please try again.');
      }
   });
}

module.exports = { registerReactionHandlers };
