const db = require('./database');

const getRooms = db.prepare(`
   SELECT name, created_by
   FROM rooms
   ORDER BY
      CASE
         WHEN name IN ('General', 'Study', 'Random') THEN 0
         ELSE 1
      END,
      id DESC
`);

const findRoom = db.prepare(`
   SELECT name
   FROM rooms
   WHERE name = ?
`);

const createRoom = db.prepare(`
   INSERT INTO rooms (name, created_by)
   VALUES (?, ?)
`);

module.exports = { getRooms, findRoom, createRoom };