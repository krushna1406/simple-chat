const db = require('./database');

const saveMessage = db.prepare(`
   INSERT INTO messages (room, name, text)
   VALUES (?, ?, ?)
`);

const getRoomMessages = db.prepare(`
   SELECT id, room, name, text, created_at AS timeStamp
   FROM messages
   WHERE room = ?
   ORDER BY id DESC
   LIMIT 50
`);

module.exports = { saveMessage, getRoomMessages };