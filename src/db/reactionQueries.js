const db = require('./database');

const findMessage = db.prepare(`
   SELECT room, name FROM messages WHERE id = ?
`);

const findReaction = db.prepare(`
   SELECT emoji FROM message_reactions WHERE message_id = ? AND name = ?
`);

// REPLACE removes the user's old reaction on this message before adding the new one
const saveReaction = db.prepare(`
   INSERT OR REPLACE INTO message_reactions (message_id, name, emoji)
   VALUES (?, ?, ?)
`);

const deleteReaction = db.prepare(`
   DELETE FROM message_reactions WHERE message_id = ? AND name = ?
`);

const listReactions = db.prepare(`
   SELECT emoji, name FROM message_reactions WHERE message_id = ?
`);

// Returns reactions grouped by emoji, like { '👍': ['Asha', 'Ravi'] }
function getReactions(messageId) {
   const reactions = {};

   listReactions.all(messageId).forEach(({ emoji, name }) => {
      if (!reactions[emoji]) reactions[emoji] = [];
      reactions[emoji].push(name);
   });

   return reactions;
}

module.exports = { findMessage, findReaction, saveReaction, deleteReaction, getReactions };
